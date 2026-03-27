'use client'

import { useState, useEffect } from 'react'

interface TypingIndicatorProps {
  show: boolean
  text?: string
}

export default function TypingIndicator({ show, text }: TypingIndicatorProps) {
  const [dots, setDots] = useState('')

  useEffect(() => {
    if (!show) return

    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.')
    }, 500)

    return () => clearInterval(interval)
  }, [show])

  if (!show) return null

  return (
    <div className="flex items-center space-x-3 p-4 bg-lanka-dark/50 rounded-lg border border-gray-700/50">
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
      </div>
      <span className="text-sm text-gray-400">
        {text || 'AI is thinking'}{dots}
      </span>
    </div>
  )
}
