import { NextRequest } from 'next/server'
import puppeteer from 'puppeteer'
import path from 'path'
import os from 'os'
import fs from 'fs/promises'

type Provider = 'auto' | 'ollama' | 'deepseek' | 'gemini'

type AgentRequest = {
  prompt: string
  model?: string
  stream?: boolean
  provider?: Provider
  forceBrowser?: boolean
}

function env(name: string): string | undefined {
  const value = process.env[name]
  return value && value.trim().length > 0 ? value : undefined
}

function ndjson(obj: unknown): string {
  return JSON.stringify(obj) + '\n'
}

function streamText(chunks: AsyncIterable<string>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk))
        }
      } finally {
        controller.close()
      }
    },
  })
}

function shouldUseBrowser(prompt: string, forceBrowser?: boolean): boolean {
  if (forceBrowser) return true
  if (env('AGENT_BROWSER') === 'always') return true
  const p = prompt.toLowerCase()
  return (
    p.includes('http://') ||
    p.includes('https://') ||
    /\b(open|browse|website|web page|navigate|click|login|fill|form)\b/i.test(prompt)
  )
}

function extractFirstUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s)\]}>"]+/i)
  return match ? match[0] : null
}

type SearchResult = { title: string; url: string; snippet?: string }

async function browserSearchAndExtract(prompt: string, onStep: (msg: string) => void): Promise<{ results: SearchResult[]; pageText?: string; visitedUrl?: string }> {
  const urlFromPrompt = extractFirstUrl(prompt)

  onStep('Launching headless browser...')
  // IMPORTANT (Windows): provide a userDataDir so Puppeteer does not try to delete a temp profile on close,
  // which can intermittently fail with EBUSY due to file locks/AV scanners.
  const profilesRoot = path.join(os.tmpdir(), 'lankaai_puppeteer_profiles')
  await fs.mkdir(profilesRoot, { recursive: true })
  const userDataDir = await fs.mkdtemp(path.join(profilesRoot, 'profile-'))

  const browser = await puppeteer.launch({
    // Puppeteer v21 supports "new" headless; avoids the old-headless warning.
    headless: 'new' as any,
    userDataDir,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })

  try {
    const page = await browser.newPage()
    page.setDefaultNavigationTimeout(45_000)

    if (urlFromPrompt) {
      onStep(`Navigating to: ${urlFromPrompt}`)
      await page.goto(urlFromPrompt, { waitUntil: 'domcontentloaded' })
      const title = await page.title().catch(() => '')
      onStep(title ? `Page title: ${title}` : 'Loaded page')

      const pageText = await page
        .$eval('body', (el) => (el as HTMLElement).innerText)
        .then((t) => String(t).slice(0, 6000))
        .catch(() => '')

      onStep(`Extracted ~${pageText.length} chars from page`) 
      return { results: [], pageText, visitedUrl: urlFromPrompt }
    }

    // DuckDuckGo search via real browser automation
    const query = prompt.length > 200 ? prompt.slice(0, 200) : prompt
    const ddgUrl = `https://duckduckgo.com/?q=${encodeURIComponent(query)}`
    onStep(`Searching DuckDuckGo: ${query}`)
    await page.goto(ddgUrl, { waitUntil: 'domcontentloaded' })

    // Try multiple selectors (DDG layout changes)
    await page.waitForSelector('a[data-testid="result-title-a"], a.result__a', { timeout: 15_000 }).catch(() => {})

    const results = await page.evaluate(() => {
      const picked: Array<{ title: string; url: string; snippet?: string }> = []
      const anchors = Array.from(document.querySelectorAll('a[data-testid="result-title-a"], a.result__a')) as HTMLAnchorElement[]
      for (const a of anchors.slice(0, 6)) {
        const title = (a.textContent || '').trim()
        const url = a.href
        if (!title || !url) continue
        picked.push({ title, url })
      }

      // Snippets (best-effort)
      const snippetNodes = Array.from(document.querySelectorAll('[data-result="snippet"], .result__snippet')) as HTMLElement[]
      for (let i = 0; i < Math.min(picked.length, snippetNodes.length); i++) {
        const snippet = (snippetNodes[i]?.innerText || '').trim()
        if (snippet) picked[i].snippet = snippet
      }

      return picked
    })

    onStep(`Found ${results.length} search results`) 

    const first = results[0]
    if (first?.url) {
      onStep(`Opening top result: ${first.title}`)
      await page.goto(first.url, { waitUntil: 'domcontentloaded' })
      const visitedUrl = page.url()

      const pageText = await page
        .$eval('body', (el) => (el as HTMLElement).innerText)
        .then((t) => String(t).slice(0, 6000))
        .catch(() => '')

      onStep(`Extracted ~${pageText.length} chars from top result`) 
      return { results, pageText, visitedUrl }
    }

    return { results }
  } finally {
    await browser.close().catch(() => {})
    onStep('Browser closed')

    // Best-effort cleanup. If Windows locks files, ignore (prevents crashing the dev server).
    if (env('AGENT_KEEP_PROFILES') !== '1') {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          await fs.rm(userDataDir, { recursive: true, force: true })
          break
        } catch {
          await new Promise((r) => setTimeout(r, 150 * attempt))
        }
      }
    }
  }
}

async function callWebSearch(origin: string, query: string): Promise<{ results: any[]; timestamp?: string } | null> {
  try {
    const res = await fetch(`${origin}/api/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, numResults: 4 }),
    })
    if (!res.ok) return null
    const data = (await res.json()) as any
    if (!Array.isArray(data?.results)) return null
    return { results: data.results, timestamp: data.timestamp }
  } catch {
    return null
  }
}

async function* proxyChat(origin: string, req: AgentRequest, augmentedPrompt: string): AsyncGenerator<string> {
  const res = await fetch(`${origin}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: augmentedPrompt,
      model: req.model,
      stream: true,
      provider: req.provider ?? 'auto',
    }),
  })

  if (!res.ok || !res.body) {
    yield ndjson({ error: `Upstream /api/chat failed: ${res.status}` })
    yield ndjson({ done: true })
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    yield decoder.decode(value, { stream: true })
  }
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as AgentRequest

  if (!body?.prompt || typeof body.prompt !== 'string') {
    return new Response(JSON.stringify({ error: 'prompt is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const origin = request.nextUrl.origin

  async function* run(): AsyncGenerator<string> {
    yield ndjson({ type: 'agent', message: 'Agent mode enabled' })

    // MCP-like tool: web_search
    yield ndjson({ type: 'agent', tool: 'web_search', message: 'Searching the web...' })
    const searchData = await callWebSearch(origin, body.prompt)
    let searchContext = ''
    if (searchData?.results?.length) {
      yield ndjson({ type: 'agent', tool: 'web_search', message: `Found ${searchData.results.length} results` })
      searchContext += `\n\n=== WEB SEARCH RESULTS ===\nSearch performed at: ${searchData.timestamp || new Date().toISOString()}\n\n`
      searchContext += searchData.results
        .map((r: any, i: number) => {
          let out = `[${i + 1}] ${r.title}\n`
          out += `URL: ${r.url}\n`
          out += `Summary: ${r.snippet}\n`
          if (r.content) out += `Detailed Content: ${String(r.content).slice(0, 1500)}\n`
          return out
        })
        .join('\n---\n\n')
      searchContext += '\n=== END SEARCH RESULTS ===\n'
    } else {
      yield ndjson({ type: 'agent', tool: 'web_search', message: 'No results (or search unavailable)' })
    }

    let browserContext = ''
    if (shouldUseBrowser(body.prompt, body.forceBrowser)) {
      const steps: string[] = []
      const onStep = (msg: string) => {
        steps.push(msg)
      }

      try {
        const { results, pageText, visitedUrl } = await browserSearchAndExtract(body.prompt, (m) => {
          onStep(m)
        })

        for (const step of steps) {
          yield ndjson({ type: 'agent', tool: 'browser', message: step })
        }

        if (results.length > 0) {
          const formatted = results
            .slice(0, 5)
            .map((r, i) => {
              const s = r.snippet ? `\n  Snippet: ${r.snippet}` : ''
              return `[${i + 1}] ${r.title}\n  URL: ${r.url}${s}`
            })
            .join('\n\n')

          browserContext += `\n\n=== BROWSER SEARCH RESULTS ===\n${formatted}\n=== END RESULTS ===\n`
        }

        if (visitedUrl) {
          browserContext += `\nVisited URL: ${visitedUrl}\n`
        }

        if (pageText) {
          browserContext += `\n\n=== PAGE TEXT (EXTRACT) ===\n${pageText}\n=== END PAGE TEXT ===\n`
        }
      } catch (err) {
        yield ndjson({ type: 'agent', tool: 'browser', message: `Browser step failed: ${String(err instanceof Error ? err.message : err)}` })
      }
    } else {
      yield ndjson({ type: 'agent', message: 'Browser automation not needed for this request' })
    }

    const augmentedPrompt = `${body.prompt}${searchContext}${browserContext}\n\nIf web/browser context is provided, use it to answer accurately and reference URLs when relevant.`

    yield ndjson({ type: 'agent', message: 'Handing off to LLM...' })
    yield* proxyChat(origin, body, augmentedPrompt)
  }

  return new Response(streamText(run()), {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
    },
  })
}
