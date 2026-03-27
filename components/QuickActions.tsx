'use client'

import { useState } from 'react'

interface QuickActionsProps {
  onAction: (prompt: string) => void
}

const actions = [
  {
    icon: '💡',
    title: 'Brainstorm Ideas',
    prompt: 'Help me brainstorm creative ideas for',
    color: 'from-yellow-500 to-orange-500'
  },
  {
    icon: '💻',
    title: 'Write Code',
    prompt: 'Write clean, well-documented code to',
    color: 'from-blue-500 to-cyan-500'
  },
  {
    icon: '📚',
    title: 'Explain Concept',
    prompt: 'Explain in simple terms:',
    color: 'from-green-500 to-emerald-500'
  },
  {
    icon: '🔍',
    title: 'Research Topic',
    prompt: 'Search and provide detailed information about',
    color: 'from-purple-500 to-pink-500'
  },
  {
    icon: '✍️',
    title: 'Write Content',
    prompt: 'Write professional content about',
    color: 'from-red-500 to-rose-500'
  },
  {
    icon: '🐛',
    title: 'Debug Code',
    prompt: 'Help me debug this code:',
    color: 'from-indigo-500 to-blue-500'
  },
  {
    icon: '📊',
    title: 'Analyze Data',
    prompt: 'Analyze and provide insights on',
    color: 'from-teal-500 to-cyan-500'
  },
  {
    icon: '🎨',
    title: 'Design Solution',
    prompt: 'Design a solution for',
    color: 'from-pink-500 to-purple-500'
  }
]

export default function QuickActions({ onAction }: QuickActionsProps) {
  const [showAll, setShowAll] = useState(false)
  
  const displayedActions = showAll ? actions : actions.slice(0, 4)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {displayedActions.map((action, idx) => (
          <button
            key={idx}
            onClick={() => onAction(action.prompt)}
            className="glass-card p-4 rounded-xl border-white/5 hover:border-white/10 transition-all active:scale-95"
          >
            <div className="text-3xl mb-2">{action.icon}</div>
            <div className="text-sm font-medium text-white">{action.title}</div>
          </button>
        ))}
      </div>
      
      {!showAll && actions.length > 4 && (
        <button
          onClick={() => setShowAll(true)}
          className="w-full glass-card py-2 px-4 rounded-lg text-sm text-gray-400 hover:text-white transition-all"
        >
          Show more actions...
        </button>
      )}
    </div>
  )
}
