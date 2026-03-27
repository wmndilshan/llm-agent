'use client'

import { useState, useEffect } from 'react'

interface ModelInfoProps {
  model: string
  isStreaming: boolean
  tokensPerSecond?: number
}

export default function ModelInfo({ model, isStreaming, tokensPerSecond }: ModelInfoProps) {
  const [showInfo, setShowInfo] = useState(false)

  const getModelInfo = (modelName: string) => {
    if (modelName.includes('qwen') && modelName.includes('coder')) {
      return {
        name: 'Qwen Coder',
        specialty: '💻 Code Specialist',
        description: 'Optimized for programming tasks, debugging, and code generation',
        color: 'text-blue-400'
      }
    } else if (modelName.includes('deepseek')) {
      return {
        name: 'DeepSeek',
        specialty: '🧠 Reasoning Expert',
        description: 'Advanced reasoning and analytical thinking capabilities',
        color: 'text-purple-400'
      }
    } else if (modelName.includes('qwen')) {
      return {
        name: 'Qwen',
        specialty: '⚡ Fast & Efficient',
        description: 'Quick responses for general queries',
        color: 'text-green-400'
      }
    }
    return {
      name: modelName,
      specialty: '🤖 General AI',
      description: 'All-purpose language model',
      color: 'text-gray-400'
    }
  }

  const info = getModelInfo(model)

  return (
    <div className="relative">
      <button
        onClick={() => setShowInfo(!showInfo)}
        className="flex items-center space-x-2 px-3 py-1.5 glass-card rounded-xl hover:shadow-glow transition-all duration-300 hover:scale-105"
      >
        <div className={`w-1.5 h-1.5 rounded-full ${isStreaming ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></div>
        <span className="text-xs text-gray-300">{info.specialty}</span>
        {tokensPerSecond && (
          <span className="text-xs text-purple-400 font-mono">
            {tokensPerSecond.toFixed(1)} tok/s
          </span>
        )}
      </button>

      {showInfo && (
        <div className="absolute top-full mt-2 left-0 w-72 glass-card border-white/20 rounded-2xl shadow-glow-lg p-5 z-50 animate-fade-in">
          <div className="flex items-start justify-between mb-3">
            <h3 className={`font-semibold text-lg ${info.color}`}>{info.name}</h3>
            <button
              onClick={() => setShowInfo(false)}
              className="text-gray-400 hover:text-white transition-colors hover:scale-110 transform"
            >
              ×
            </button>
          </div>
          <p className="text-sm text-gray-300 mb-4 leading-relaxed">{info.description}</p>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-gray-400 glass-card px-3 py-2 rounded-lg">
              <span>Model:</span>
              <span className="text-gray-200 font-mono">{model}</span>
            </div>
            {isStreaming && (
              <div className="flex justify-between text-gray-400 glass-card px-3 py-2 rounded-lg">
                <span>Status:</span>
                <span className="text-green-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
                  Streaming
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
