'use client'

import { Message } from '@/app/page'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { useState } from 'react'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

interface ChatMessageProps {
  message: Message
  isStreaming?: boolean
}

function looksLikeInlineMath(s: string): boolean {
  const t = s.trim()
  if (!t) return false

  // Strong TeX signals
  if (/[\\^_{}]/.test(t)) return true

  // Simple factorial like n! or 5!
  if (/^[a-zA-Z]{1,2}\s*!$/.test(t)) return true
  if (/^\d+\s*!$/.test(t)) return true

  // Power expressions like (x-a)^n (kept small)
  if (/^\([^\n]{1,60}\)\s*\^\s*[a-zA-Z0-9]{1,6}$/.test(t)) return true

  return false
}

function normalizeMathDelimiters(markdown: string): string {
  // Only transform outside triple-backtick code fences.
  const lines = markdown.split('\n')
  let inFence = false

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trimStart()

    if (trimmed.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence) continue

    let out = line

    // Convert TeX delimiters \( \) and \[ \] into $ and $$
    out = out.replace(/\\\[((?:.|\n)*?)\\\]/g, (_, inner) => `$$${String(inner).trim()}$$`)
    out = out.replace(/\\\((.*?)\\\)/g, (_, inner) => `$${String(inner).trim()}$`)

    // Convert parenthesized LaTeX-ish expressions into inline math.
    // Example: ( f^{(n)}(a) ) -> $f^{(n)}(a)$
    out = out.replace(/\(([^\n]{1,140})\)/g, (full, inner) => {
      const candidate = String(inner)
      if (!looksLikeInlineMath(candidate)) return full
      const trimmedCandidate = candidate.trim()
      // Avoid double-wrapping if user already used $...$
      if (trimmedCandidate.startsWith('$') && trimmedCandidate.endsWith('$')) return full
      return `$${trimmedCandidate}$`
    })

    lines[i] = out
  }

  return lines.join('\n')
}

export default function ChatMessage({ message, isStreaming = false }: ChatMessageProps) {
  const isUser = message.role === 'user'
  const [copied, setCopied] = useState(false)

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={`flex items-start mb-6 group ${isUser ? 'justify-end' : ''} ${message.isThinking ? 'animate-pulse-slow' : ''}`}>
      {!isUser && (
        <div className="w-10 h-10 rounded-xl bg-blue-600/80 flex items-center justify-center mr-4 flex-shrink-0">
          <span className="text-sm font-bold">AI</span>
        </div>
      )}
      
      <div className={`flex-1 ${isUser ? 'flex justify-end' : ''}`}>
        <div
          className={`rounded-2xl px-6 py-4 max-w-[85%] transition-all duration-300 ${
            isUser
              ? 'bg-blue-600/90 text-white ml-auto'
              : 'glass-card text-gray-100'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          ) : (
            <div className="markdown-content">
              <ReactMarkdown
                remarkPlugins={[remarkMath]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  code({ node, inline, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || '')
                    const codeString = String(children).replace(/\n$/, '')
                    
                    return !inline && match ? (
                      <div className="relative group">
                        <button
                          onClick={() => copyToClipboard(codeString)}
                          className="absolute right-2 top-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          {copied ? 'Copied!' : 'Copy'}
                        </button>
                        <div className="text-xs text-gray-400 mb-2 px-4 pt-2">
                          {match[1]}
                        </div>
                        <SyntaxHighlighter
                          style={vscDarkPlus}
                          language={match[1]}
                          PreTag="div"
                          {...props}
                        >
                          {codeString}
                        </SyntaxHighlighter>
                      </div>
                    ) : (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    )
                  },
                  p({ children }) {
                    return <p className="mb-4 last:mb-0">{children}</p>
                  },
                  ul({ children }) {
                    return <ul className="list-disc list-inside mb-4 space-y-2">{children}</ul>
                  },
                  ol({ children }) {
                    return <ol className="list-decimal list-inside mb-4 space-y-2">{children}</ol>
                  },
                  li({ children }) {
                    return <li className="ml-4">{children}</li>
                  },
                  h1({ children }) {
                    return <h1 className="text-2xl font-bold mb-4 mt-6">{children}</h1>
                  },
                  h2({ children }) {
                    return <h2 className="text-xl font-bold mb-3 mt-5">{children}</h2>
                  },
                  h3({ children }) {
                    return <h3 className="text-lg font-bold mb-2 mt-4">{children}</h3>
                  },
                  blockquote({ children }) {
                    return (
                      <blockquote className="border-l-4 border-blue-500 pl-4 my-4 italic text-gray-300">
                        {children}
                      </blockquote>
                    )
                  },
                  a({ href, children }) {
                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 underline"
                      >
                        {children}
                      </a>
                    )
                  },
                }}
              >
                {normalizeMathDelimiters(message.content)}
              </ReactMarkdown>
              {!isUser && isStreaming && (
                <span className="inline-block w-2 h-4 ml-1 bg-blue-400 animate-pulse"></span>
              )}
            </div>
          )}
        </div>
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center ml-4 flex-shrink-0">
          <span className="text-sm font-bold">U</span>
        </div>
      )}
    </div>
  )
}
