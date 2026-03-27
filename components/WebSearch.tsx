'use client'

import { useState } from 'react'

interface SearchResult {
  title: string
  url: string
  snippet: string
}

interface WebSearchProps {
  onSearchComplete?: (results: SearchResult[]) => void
}

export default function WebSearch({ onSearchComplete }: WebSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  const performSearch = async () => {
    if (!query.trim()) return

    setIsSearching(true)
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, numResults: 5 }),
      })

      const data = await response.json()
      if (data.results) {
        setResults(data.results)
        onSearchComplete?.(data.results)
      }
    } catch (error) {
      console.error('Search failed:', error)
    } finally {
      setIsSearching(false)
    }
  }

  const fetchPageContent = async (url: string) => {
    try {
      const response = await fetch('/api/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })

      const data = await response.json()
      return data.content
    } catch (error) {
      console.error('Fetch failed:', error)
      return null
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 glass-card hover:shadow-glow rounded-xl transition-all duration-300 hover:scale-110"
        title="Web Search"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          className="w-5 h-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-12 right-0 w-96 glass-card border-white/20 rounded-2xl shadow-glow-lg z-50 p-5 animate-fade-in">
          <div className="flex items-center mb-4 gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && performSearch()}
              placeholder="Search the web..."
              className="flex-1 glass-card text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder:text-gray-400"
            />
            <button
              onClick={performSearch}
              disabled={isSearching}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm disabled:opacity-50 transition-all"
            >
              {isSearching ? '...' : 'Search'}
            </button>
          </div>

          {results.length > 0 && (
            <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar">
              {results.map((result, idx) => (
                <div
                  key={idx}
                  className="glass-card p-4 rounded-xl hover:border-white/20 transition-all duration-300 hover:scale-[1.02] hover:shadow-glow"
                >
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-purple-400 font-semibold text-sm block mb-2 transition-colors"
                  >
                    {result.title}
                  </a>
                  <p className="text-xs text-gray-400 mb-2 truncate">{result.url}</p>
                  <p className="text-xs text-gray-300 leading-relaxed">{result.snippet}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
