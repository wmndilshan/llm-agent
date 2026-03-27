import { NextResponse } from 'next/server'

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

export async function GET() {
  const baseUrl = env('OLLAMA_BASE_URL') ?? 'http://localhost:11434'
  const timeout = withTimeout(Number(env('OLLAMA_TIMEOUT_MS') ?? 1500))

  try {
    const res = await fetch(`${baseUrl}/api/tags`, {
      signal: timeout.signal,
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })

    if (res.ok) {
      const data = (await res.json()) as any
      const models = Array.isArray(data?.models) ? data.models.map((m: any) => m?.name).filter(Boolean) : []
      if (models.length > 0) {
        return NextResponse.json({ models, source: 'ollama' }, { headers: { 'Cache-Control': 'no-store' } })
      }
    }
  } catch {
    // ignore and fall back
  } finally {
    timeout.clear()
  }

  const fallbackModels = [
    env('OLLAMA_MODEL') ?? 'qwen2.5-coder:3b',
    env('DEEPSEEK_MODEL') ?? 'deepseek-chat',
    env('GEMINI_MODEL') ?? 'gemini-1.5-flash',
  ]

  return NextResponse.json(
    { models: Array.from(new Set(fallbackModels.filter(Boolean))), source: 'fallback' },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
