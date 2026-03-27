'use client'

import WebSearch from './WebSearch'
import ModelInfo from './ModelInfo'

interface HeaderProps {
  selectedModel: string
  availableModels: string[]
  onModelChange: (model: string) => void
  onToggleSidebar: () => void
  sidebarOpen: boolean
  agentMode?: boolean
  onToggleAgentMode?: () => void
  webSearchEnabled?: boolean
  onToggleWebSearch?: () => void
  onToggleDocuments?: () => void
  documentsOpen?: boolean
  exportButton?: React.ReactNode
  isStreaming?: boolean
  tokensPerSecond?: number
}

export default function Header({
  selectedModel,
  availableModels,
  onModelChange,
  onToggleSidebar,
  sidebarOpen,
  agentMode = false,
  onToggleAgentMode,
  webSearchEnabled = true,
  onToggleWebSearch,
  onToggleDocuments,
  documentsOpen = false,
  exportButton,
  isStreaming = false,
  tokensPerSecond = 0,
}: HeaderProps) {
  return (
    <div className="border-b border-white/10 glass px-4 py-4 relative z-10">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={onToggleSidebar}
            className="p-2.5 hover:glass-card rounded-xl transition-all hover:scale-110"
            title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
              />
            </svg>
          </button>

          <ModelInfo 
            model={selectedModel} 
            isStreaming={isStreaming}
            tokensPerSecond={tokensPerSecond}
          />
        </div>

        <div className="flex items-center space-x-4">
          <WebSearch />

          {onToggleAgentMode && (
            <button
              onClick={onToggleAgentMode}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                agentMode
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
              title={agentMode ? 'Agent mode enabled' : 'Agent mode disabled'}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.75 3.75h4.5m-4.5 0a2.25 2.25 0 00-2.25 2.25v1.5a2.25 2.25 0 002.25 2.25h4.5A2.25 2.25 0 0016.5 7.5V6a2.25 2.25 0 00-2.25-2.25m-4.5 0V3m4.5.75V3M7.5 12.75h9m-9 3h9m-9 3h6.75"
                />
              </svg>
              <span>{agentMode ? 'Agent' : 'Agent Off'}</span>
            </button>
          )}
          
          {exportButton}

          {onToggleDocuments && (
            <button
              onClick={onToggleDocuments}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                documentsOpen
                  ? 'bg-purple-600 text-white hover:bg-purple-700'
                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
              title={documentsOpen ? 'Hide documents' : 'Show documents'}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                />
              </svg>
              <span>PDF</span>
            </button>
          )}
          
          {onToggleWebSearch && (
            <button
              onClick={onToggleWebSearch}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                webSearchEnabled
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
              title={webSearchEnabled ? 'Web search enabled' : 'Web search disabled'}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418"
                />
              </svg>
              <span>{webSearchEnabled ? 'Web' : 'Off'}</span>
            </button>
          )}

          <select
            value={selectedModel}
            onChange={(e) => onModelChange(e.target.value)}
            className="bg-lanka-darker text-white rounded-lg px-4 py-2 text-sm border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {availableModels.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
