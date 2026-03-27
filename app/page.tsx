'use client'

import { useState, useRef, useEffect } from 'react'
import ChatMessage from '@/components/ChatMessage'
import ChatInput from '@/components/ChatInput'
import Sidebar from '@/components/Sidebar'
import Header from '@/components/Header'
import FileUploader from '@/components/FileUploader'
import DocumentList from '@/components/DocumentList'
import ExportButton from '@/components/ExportButton'
import QuickActions from '@/components/QuickActions'
import ModelInfo from '@/components/ModelInfo'
import TypingIndicator from '@/components/TypingIndicator'
import ToastContainer, { showToast } from '@/components/ToastContainer'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  thinking?: string
  isThinking?: boolean
}

export interface Chat {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  documentIds?: string[]
}

export interface PDFDocument {
  id: string
  filename: string
  pages: number
  chunks: string[]
  uploadedAt: Date
}

export default function Home() {
  const [chats, setChats] = useState<Chat[]>([])
  const [currentChatId, setCurrentChatId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isThinking, setIsThinking] = useState(false)
  const [thinkingText, setThinkingText] = useState('')
  const [agentMode, setAgentMode] = useState(false)
  const [selectedModel, setSelectedModel] = useState('qwen2.5-coder:3b')
  const [availableModels, setAvailableModels] = useState<string[]>([])
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [webSearchEnabled, setWebSearchEnabled] = useState(true)
  const [documents, setDocuments] = useState<PDFDocument[]>([])
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null)
  const [showDocumentPanel, setShowDocumentPanel] = useState(false)
  const [tokensPerSecond, setTokensPerSecond] = useState(0)
  const [streamStartTime, setStreamStartTime] = useState<number>(0)
  const [tokenCount, setTokenCount] = useState(0)
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const currentChat = chats.find(chat => chat.id === currentChatId)
  const selectedDoc = documents.find(doc => doc.id === selectedDocId)

  useEffect(() => {
    // Fetch available models from Ollama
    const fetchModels = async () => {
      try {
        const res = await fetch('/api/models', { cache: 'no-store' })
        const data = await res.json()
        const rawModels = Array.isArray(data?.models) ? data.models : []
        const models = rawModels
          .map((m: any) => (typeof m === 'string' ? m : m?.name))
          .filter(Boolean)
        setAvailableModels(models)
        if (models.length > 0 && !selectedModel) {
          setSelectedModel(models[0])
        }
      } catch (err) {
        console.error('Failed to fetch models:', err)
        // Fallback to default models
        setAvailableModels(['qwen2.5-coder:3b', 'deepseek-r1:1.5b'])
      }
    }

    fetchModels()
  }, [selectedModel])

  useEffect(() => {
    scrollToBottom()
  }, [currentChat?.messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const createNewChat = () => {
    const newChat: Chat = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [],
      createdAt: new Date(),
    }
    setChats(prev => [newChat, ...prev])
    setCurrentChatId(newChat.id)
  }

  const deleteChat = (chatId: string) => {
    setChats(prev => prev.filter(chat => chat.id !== chatId))
    if (currentChatId === chatId) {
      setCurrentChatId(null)
    }
  }

  const sendMessage = async (content: string) => {
    if (!content.trim()) return

    // Create new chat if none exists
    let chatId = currentChatId
    if (!chatId) {
      const newChat: Chat = {
        id: Date.now().toString(),
        title: content.slice(0, 50) + (content.length > 50 ? '...' : ''),
        messages: [],
        createdAt: new Date(),
      }
      setChats(prev => [newChat, ...prev])
      chatId = newChat.id
      setCurrentChatId(chatId)
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    }

    // Add user message
    setChats(prev => prev.map(chat => 
      chat.id === chatId 
        ? { 
            ...chat, 
            messages: [...chat.messages, userMessage],
            title: chat.messages.length === 0 ? content.slice(0, 50) : chat.title
          }
        : chat
    ))

    setIsLoading(true)
    setIsThinking(true)
    setThinkingText('Analyzing query...')

    try {
      // Smart model selection based on query type
      let modelToUse = selectedModel
      const isCodeQuery = /code|program|function|debug|implement|script|algorithm/i.test(content)
      const isReasoningQuery = /why|explain|reason|analyze|compare|think|problem|solve|step/i.test(content)
      
      if (isCodeQuery && availableModels.includes('qwen2.5-coder:3b')) {
        modelToUse = 'qwen2.5-coder:3b'
        setThinkingText('Using code specialist model...')
      } else if (isReasoningQuery && availableModels.includes('deepseek-r1:1.5b')) {
        modelToUse = 'deepseek-r1:1.5b'
        setThinkingText('Using reasoning model...')
      }

      // Check if query needs RAG from uploaded documents
      let ragContext = ''
      if (selectedDoc && selectedDoc.chunks.length > 0) {
        setThinkingText('Searching document...')
        
        try {
          const ragResponse = await fetch('/api/rag-search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              query: content,
              chunks: selectedDoc.chunks,
            }),
          })

          const ragData = await ragResponse.json()
          
          if (ragData.success && ragData.relevantContext) {
            ragContext = `\n\nRelevant information from document "${selectedDoc.filename}":\n${ragData.relevantContext}\n`
          }
        } catch (ragError) {
          console.error('RAG search failed:', ragError)
        }
      }

      // Check if query needs web search (more aggressive detection)
      const needsWebSearch = !agentMode && webSearchEnabled && /search|find|latest|current|news|today|price|stock|weather|what is|who is|when|where|how to|explain|define|now|recent/i.test(content)
      let searchContext = ''

      if (needsWebSearch) {
        setThinkingText('Searching the web...')
        
        try {
          const searchResponse = await fetch('/api/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: content, numResults: 4 }),
          })

          const searchData = await searchResponse.json()
          
          if (searchData.results && searchData.results.length > 0) {
            setThinkingText('Analyzing search results...')
            
            // Build comprehensive search context
            searchContext = '\n\n=== WEB SEARCH RESULTS ===\n' +
              `Search performed at: ${searchData.timestamp || new Date().toISOString()}\n\n` +
              searchData.results.map((r: any, i: number) => {
                let resultText = `[${i + 1}] ${r.title}\n`
                resultText += `URL: ${r.url}\n`
                resultText += `Summary: ${r.snippet}\n`
                
                // Include full content if available
                if (r.content) {
                  resultText += `Detailed Content: ${r.content.slice(0, 1500)}\n`
                }
                
                return resultText
              }).join('\n---\n\n') +
              '\n=== END SEARCH RESULTS ===\n'
          }
        } catch (searchError) {
          console.error('Search failed:', searchError)
        }
      }

      setThinkingText('Generating response...')

      // Build conversation history for context (last 15 messages)
      const chat = chats.find(c => c.id === chatId)
      const conversationHistory = chat?.messages.slice(-15).map(msg => 
        `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
      ).join('\n\n') || ''

      // System instruction with conversation awareness
      const systemInstruction = `You are LankaAI, a helpful and professional assistant.

CONTEXT AWARENESS:
- Remember information from earlier messages in the conversation
- When user says "it", "that", "them" - refer back to previous context
- Build upon previous answers naturally

${searchContext ? `WEB SEARCH DATA:
- You have been provided with REAL-TIME web search results
- Extract and cite specific information (prices, dates, facts)
- Always mention the source URL when using web data
- Present current/latest information from the search results
- For stock prices, news, or time-sensitive info: use the web data provided
` : ''}

MATH FORMATTING (LaTeX):
Display math (centered): $$equation$$
Inline math (in text): $variable$

IMPORTANT:
- Do NOT wrap LaTeX in plain parentheses like ( x^2 ) — use $x^2$ instead
- If you use TeX delimiters, prefer $...$ / $$...$$ (not \(\) or \[\])

Common LaTeX:
- Fractions: \\frac{numerator}{denominator}
- Superscripts: x^2, x^{2n}
- Subscripts: x_i, x_{ij}
- Square roots: \\sqrt{x}, \\sqrt[n]{x}
- Integrals: \\int_a^b f(x)dx
- Summations: \\sum_{i=1}^n x_i
- Greek: \\alpha, \\beta, \\gamma, \\theta, \\pi
- Operators: \\max, \\min, \\lim, \\log
- Relations: \\approx, \\leq, \\geq, \\neq
- Dots: \\dots, \\cdots, \\ldots
- Arrows: \\to, \\rightarrow, \\Rightarrow

Examples:
Display: "The forward pass is: $$Y = x + a_1 f(x) + a_2 g(x) + \\dots + a_m h(x)$$"
Inline: "where $x$ is the input vector and $a_1, a_2, \\dots, a_m$ are correction weights"
NO \\boxed{} - use $$answer$$ instead

Write clean, accurate responses using provided web search data when available.

`

      // Build full prompt with memory and context
      let fullPrompt = systemInstruction
      
      if (conversationHistory) {
        fullPrompt += `\nPrevious conversation:\n${conversationHistory}\n\n`
      }
      
      fullPrompt += `Current query: ${content}`
      
      if (ragContext) {
        fullPrompt += ragContext
      }
      if (searchContext) {
        fullPrompt += searchContext
      }
      
      if (ragContext || searchContext) {
        fullPrompt += '\n\nBased on the conversation history and above information, please provide a comprehensive answer.'
      }

      const endpoint = agentMode ? '/api/agent' : '/api/chat'
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: modelToUse,
          prompt: fullPrompt,
          stream: true,
          provider: 'auto',
          ...(agentMode ? { forceBrowser: true } : {}),
        }),
      })

      if (!response.ok) {
        throw new Error(`Chat request failed: ${response.status}`)
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let assistantMessage = ''
      let thinkingContent = ''
      let hasStartedResponse = false
      let partialChunk = '' // Buffer for incomplete JSON

      const assistantMessageId = (Date.now() + 1).toString()
      
      // Token tracking
      setStreamStartTime(Date.now())
      setTokenCount(0)
      setStreamingMessageId(assistantMessageId)

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) {
            setStreamingMessageId(null)
            setIsThinking(false)
            setThinkingText('')
            setTokenCount(0)
            
            // Ensure final message is saved even if thinking phase never ended
            if (assistantMessage.trim()) {
              setChats(prev => prev.map(chat => {
                if (chat.id !== chatId) return chat
                
                const existingMsg = chat.messages.find(m => m.id === assistantMessageId)
                if (existingMsg) {
                  return {
                    ...chat,
                    messages: chat.messages.map(m =>
                      m.id === assistantMessageId
                        ? { ...m, content: assistantMessage, isThinking: false }
                        : m
                    ),
                  }
                } else {
                  return {
                    ...chat,
                    messages: [
                      ...chat.messages,
                      {
                        id: assistantMessageId,
                        role: 'assistant',
                        content: assistantMessage,
                        timestamp: new Date(),
                        isThinking: false,
                      },
                    ],
                  }
                }
              }))
            }
            break
          }

          const chunk = decoder.decode(value, { stream: true })
          
          // Append to buffer and split by newlines
          partialChunk += chunk
          const lines = partialChunk.split('\n')
          
          // Keep the last incomplete line in buffer
          partialChunk = lines.pop() || ''

          for (const line of lines) {
            // Skip empty lines
            const trimmedLine = line.trim()
            if (!trimmedLine || trimmedLine.length < 2) continue
            
            try {
              const json = JSON.parse(trimmedLine)
              
              if (json.type === 'agent' && json.message) {
                // Stream agent/tool steps into the existing thinking panel
                thinkingContent += `${thinkingContent ? '\n' : ''}${json.tool ? `[${json.tool}] ` : ''}${json.message}`
                setThinkingText(thinkingContent)
                continue
              }

              if (json.response) {
                const isReasoningModel = modelToUse.includes('deepseek') || modelToUse.includes('r1')
                
                // Always accumulate all content
                assistantMessage += json.response
                
                // Show thinking phase for initial content only
                if (!hasStartedResponse) {
                  thinkingContent += json.response
                  setThinkingText(thinkingContent)
                  
                  // Quick transition - show response immediately for better UX
                  if (isReasoningModel) {
                    // For reasoning models: show brief thinking, then stream response
                    if (thinkingContent.length > 30 || thinkingContent.includes('\n')) {
                      hasStartedResponse = true
                      setIsThinking(false)
                    }
                  } else {
                    // For regular models: minimal thinking, start showing immediately
                    if (thinkingContent.length > 10) {
                      hasStartedResponse = true
                      setIsThinking(false)
                    }
                  }
                }
                
                // Update token stats
                setTokenCount(prev => {
                  const newCount = prev + 1
                  const elapsed = (Date.now() - streamStartTime) / 1000
                  if (elapsed > 0) {
                    setTokensPerSecond(newCount / elapsed)
                  }
                  return newCount
                })
                
                // Update message in real-time - show as it's being generated
                if (hasStartedResponse) {
                  setChats(prev => prev.map(chat => {
                    if (chat.id !== chatId) return chat
                    
                    const existingMsg = chat.messages.find(m => m.id === assistantMessageId)
                    if (existingMsg) {
                      return {
                        ...chat,
                        messages: chat.messages.map(m =>
                          m.id === assistantMessageId
                            ? { ...m, content: assistantMessage, isThinking: false }
                            : m
                        ),
                      }
                    } else {
                      return {
                        ...chat,
                        messages: [
                          ...chat.messages,
                          {
                            id: assistantMessageId,
                            role: 'assistant',
                            content: assistantMessage,
                            timestamp: new Date(),
                            isThinking: false,
                          },
                        ],
                      }
                    }
                  }))
                }
              }
            } catch (parseError) {
              // Silently skip malformed JSON chunks (common in streaming)
              // Only log if it's a significant error
              if (line.length > 10) {
                console.warn('Skipping malformed JSON chunk:', line.slice(0, 50))
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error sending message:', error)
      setIsThinking(false)
      setThinkingText('')
      setStreamingMessageId(null)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please check your LLM connection (Ollama) or API keys in .env.',
        timestamp: new Date(),
      }
      setChats(prev => prev.map(chat =>
        chat.id === chatId
          ? { ...chat, messages: [...chat.messages, errorMessage] }
          : chat
      ))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex h-screen bg-lanka-darker overflow-hidden">
      <Sidebar
        chats={chats}
        currentChatId={currentChatId}
        onNewChat={createNewChat}
        onSelectChat={setCurrentChatId}
        onDeleteChat={deleteChat}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <div className="flex-1 flex flex-col">
        <Header
          selectedModel={selectedModel}
          availableModels={availableModels}
          onModelChange={setSelectedModel}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          sidebarOpen={sidebarOpen}
          agentMode={agentMode}
          onToggleAgentMode={() => setAgentMode(v => !v)}
          webSearchEnabled={webSearchEnabled}
          onToggleWebSearch={() => setWebSearchEnabled(!webSearchEnabled)}
          onToggleDocuments={() => setShowDocumentPanel(!showDocumentPanel)}
          documentsOpen={showDocumentPanel}
          isStreaming={isLoading}
          tokensPerSecond={tokensPerSecond}
          exportButton={
            currentChat && (
              <ExportButton
                chatMessages={currentChat.messages}
                chatTitle={currentChat.title}
              />
            )
          }
        />

        <div className="flex-1 overflow-y-auto">
          {!currentChat || currentChat.messages.length === 0 ? (
            <div className="flex items-center justify-center h-full overflow-y-auto">
              <div className="text-center max-w-5xl px-4 py-8">
                <div className="mb-8">
                  <h1 className="text-7xl font-bold bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 bg-clip-text text-transparent mb-4 animate-gradient">
                    LankaAI
                  </h1>
                  <p className="text-xl text-gray-300 mb-2 font-light">
                    Your Advanced Local AI Assistant
                  </p>
                  <div className="flex items-center justify-center space-x-6 text-sm text-gray-400">
                    <div className="flex items-center space-x-2 glass-card px-3 py-1.5 rounded-full">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                      <span>Ollama Connected</span>
                    </div>
                    {documents.length > 0 && (
                      <div className="flex items-center space-x-2 glass-card px-3 py-1.5 rounded-full">
                        <span>📄</span>
                        <span>{documents.length} Documents</span>
                      </div>
                    )}
                    {webSearchEnabled && (
                      <div className="flex items-center space-x-2 glass-card px-3 py-1.5 rounded-full">
                        <span>🌐</span>
                        <span>Web Search Active</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-10">
                  <h2 className="text-lg font-semibold mb-6 text-gray-300 flex items-center justify-center gap-2">
                    <span className="text-2xl">✨</span>
                    Quick Actions
                  </h2>
                  <QuickActions 
                    onAction={(prompt) => {
                      if (!currentChatId) {
                        createNewChat()
                      }
                      // Give time for chat to be created
                      setTimeout(() => {
                        const input = document.querySelector('textarea')
                        if (input) {
                          input.value = prompt + ' '
                          input.focus()
                        }
                      }, 100)
                    }} 
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="glass-card p-6 rounded-xl border-blue-500/20 hover:border-blue-500/40 transition-all">
                    <div className="text-3xl mb-3">🚀</div>
                    <h3 className="font-semibold mb-2 text-blue-400">Smart Routing</h3>
                    <p className="text-sm text-gray-400">Auto-selects best model for your query</p>
                  </div>
                  <div className="glass-card p-6 rounded-xl border-purple-500/20 hover:border-purple-500/40 transition-all">
                    <div className="text-3xl mb-3">📚</div>
                    <h3 className="font-semibold mb-2 text-purple-400">PDF RAG</h3>
                    <p className="text-sm text-gray-400">Upload docs and query their content</p>
                  </div>
                  <div className="glass-card p-6 rounded-xl border-green-500/20 hover:border-green-500/40 transition-all">
                    <div className="text-3xl mb-3">🌐</div>
                    <h3 className="font-semibold mb-2 text-green-400">Web Search</h3>
                    <p className="text-sm text-gray-400">Real-time information from the web</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto px-4 py-8">
              {currentChat.messages.map((message) => (
                <ChatMessage 
                  key={message.id} 
                  message={message} 
                  isStreaming={streamingMessageId === message.id}
                />
              ))}
              {isThinking && thinkingText && (
                <div className="flex items-start mb-6 animate-fade-in">
                  <div className="w-10 h-10 rounded-xl bg-blue-600/80 flex items-center justify-center mr-4 flex-shrink-0">
                    <span className="text-sm font-bold">AI</span>
                  </div>
                  <div className="flex-1">
                    <div className="rounded-2xl px-6 py-4 glass-card border-purple-500/30">
                      <div className="text-xs text-gray-300 mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <svg className="animate-spin h-3 w-3 text-purple-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span className="font-medium">
                            {thinkingText.includes('web') || thinkingText.includes('Searching') ? '🌐 ' : '🧠 '}
                            {thinkingText.includes('web') || thinkingText.includes('Searching') ? 'Web Search' : 'Thinking Process'}
                          </span>
                        </div>
                        <ModelInfo 
                          model={selectedModel} 
                          isStreaming={isLoading}
                          tokensPerSecond={tokensPerSecond}
                        />
                      </div>
                      <div className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap font-mono bg-black/30 rounded-xl p-4 border-l-4 border-gradient-to-b from-purple-500 to-pink-500 shadow-inner">
                        {thinkingText}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {isLoading && !isThinking && (
                <TypingIndicator show={true} text="Generating response" />
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <ChatInput onSendMessage={sendMessage} disabled={isLoading} />
      </div>

      {/* Document Panel */}
      {showDocumentPanel && (
        <div className="w-96 bg-lanka-dark border-l border-gray-700 flex flex-col">
          <div className="p-4 border-b border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Documents</h2>
              <button
                onClick={() => setShowDocumentPanel(false)}
                className="p-1 hover:bg-gray-800 rounded transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-5 h-5"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <FileUploader
              onFileUploaded={(doc) => {
                setDocuments(prev => [...prev, doc])
                setSelectedDocId(doc.id)
              }}
            />
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {selectedDoc && (
              <div className="mb-4 p-3 bg-blue-500/20 border border-blue-500 rounded-lg">
                <p className="text-xs text-blue-400 mb-1">Active Document:</p>
                <p className="text-sm font-medium">{selectedDoc.filename}</p>
                <p className="text-xs text-gray-400 mt-1">
                  Queries will search this document first
                </p>
              </div>
            )}
            <DocumentList
              documents={documents}
              onRemoveDocument={(id) => {
                setDocuments(prev => prev.filter(doc => doc.id !== id))
                if (selectedDocId === id) {
                  setSelectedDocId(null)
                }
              }}
              onSelectDocument={(doc) => {
                setSelectedDocId(selectedDocId === doc.id ? null : doc.id)
              }}
              selectedDocId={selectedDocId || undefined}
            />
          </div>
        </div>
      )}
    </div>
  )
}
