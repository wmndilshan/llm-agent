import { NextRequest } from 'next/server'

type Provider = 'auto' | 'ollama' | 'deepseek' | 'gemini'

type ChatRequest = {
  prompt: string
  model?: string
  stream?: boolean
  provider?: Provider
}

function env(name: string): string | undefined {
  const value = process.env[name]
  return value && value.trim().length > 0 ? value : undefined
}

function withTimeout(ms: number) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), ms)
  return {
    signal: controller.signal,
    clear: () => clearTimeout(timeout),
  }
}

function ndjsonLine(obj: unknown): string {
  return JSON.stringify(obj) + '\n'
}

function streamText(lines: AsyncIterable<string>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const line of lines) {
          controller.enqueue(encoder.encode(line))
        }
      } finally {
        controller.close()
      }
    },
  })
}

async function* proxyOllamaGenerate(prompt: string, model?: string): AsyncGenerator<string> {
  const baseUrl = env('OLLAMA_BASE_URL') ?? 'http://localhost:11434'
  const timeout = withTimeout(Number(env('OLLAMA_TIMEOUT_MS') ?? 2500))
  try {
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: timeout.signal,
      body: JSON.stringify({
        model: model ?? env('OLLAMA_MODEL') ?? 'qwen:0.5b',
        prompt,
        stream: true,
      }),
    })

    if (!res.ok || !res.body) {
      throw new Error(`Ollama error: ${res.status}`)
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const parts = buffer.split('\n')
      buffer = parts.pop() ?? ''

      for (const part of parts) {
        const line = part.trim()
        if (!line) continue
        try {
          const json = JSON.parse(line)
          if (json?.response) {
            yield ndjsonLine({ response: String(json.response) })
          }
          if (json?.done) {
            yield ndjsonLine({ done: true })
          }
        } catch {
          // ignore malformed streaming chunks
        }
      }
    }
  } finally {
    timeout.clear()
  }
}

async function* proxyDeepSeek(prompt: string): AsyncGenerator<string> {
  const apiKey = env('DEEPSEEK_API_KEY')
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY not set')

  const baseUrl = env('DEEPSEEK_BASE_URL') ?? 'https://api.deepseek.com'
  const model = env('DEEPSEEK_MODEL') ?? 'deepseek-chat'

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      stream: true,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!res.ok || !res.body) {
    throw new Error(`DeepSeek error: ${res.status}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const raw of lines) {
      const line = raw.trim()
      if (!line) continue
      if (!line.startsWith('data:')) continue

      const data = line.slice('data:'.length).trim()
      if (data === '[DONE]') {
        yield ndjsonLine({ done: true })
        continue
      }

      try {
        const json = JSON.parse(data)
        const delta = json?.choices?.[0]?.delta?.content
        if (delta) {
          yield ndjsonLine({ response: String(delta) })
        }
      } catch {
        // ignore
      }
    }
  }
}

async function* proxyGemini(prompt: string): AsyncGenerator<string> {
  const apiKey = env('GEMINI_API_KEY')
  if (!apiKey) throw new Error('GEMINI_API_KEY not set')

  const model = env('GEMINI_MODEL') ?? 'gemini-1.5-flash'
  const baseUrl = env('GEMINI_BASE_URL') ?? 'https://generativelanguage.googleapis.com'

  // Use streaming endpoint. Response is chunked JSON objects.
  const url = `${baseUrl}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?key=${encodeURIComponent(apiKey)}`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
      },
    }),
  })

  if (!res.ok || !res.body) {
    throw new Error(`Gemini error: ${res.status}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    // Gemini streaming often returns JSON arrays/objects separated by newlines.
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const raw of lines) {
      const line = raw.trim()
      if (!line) continue
      try {
        const json = JSON.parse(line)
        const text = json?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).filter(Boolean).join('')
        if (text) {
          yield ndjsonLine({ response: String(text) })
        }
      } catch {
        // ignore
      }
    }
  }

  yield ndjsonLine({ done: true })
}

async function* runProvider(provider: Provider, req: ChatRequest): AsyncGenerator<string> {
  if (provider === 'ollama') {
    yield* proxyOllamaGenerate(req.prompt, req.model)
    return
  }
  if (provider === 'deepseek') {
    yield* proxyDeepSeek(req.prompt)
    return
  }
  if (provider === 'gemini') {
    yield* proxyGemini(req.prompt)
    return
  }
  throw new Error(`Unknown provider: ${provider}`)
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as ChatRequest
  if (!body?.prompt || typeof body.prompt !== 'string') {
    return new Response(JSON.stringify({ error: 'prompt is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const provider = (body.provider ?? (env('LLM_PROVIDER') as Provider) ?? 'auto') as Provider
  const order: Provider[] = provider === 'auto'
    ? (env('LLM_PROVIDER_ORDER')?.split(',').map(s => s.trim() as Provider).filter(Boolean) ?? ['ollama', 'deepseek', 'gemini'])
    : [provider]

  async function* run(): AsyncGenerator<string> {
    let lastError: unknown
    for (const p of order) {
      try {
        yield ndjsonLine({ provider: p, start: true })
        yield* runProvider(p, body)
        return
      } catch (err) {
        lastError = err
        // Move to next provider
      }
    }
    yield ndjsonLine({ error: 'All providers failed' })
    yield ndjsonLine({ detail: String(lastError instanceof Error ? lastError.message : lastError) })
    yield ndjsonLine({ done: true })
  }

  return new Response(streamText(run()), {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
    },
  })
}
