'use client'

import { Chat } from '@/app/page'

interface SidebarProps {
  chats: Chat[]
  currentChatId: string | null
  onNewChat: () => void
  onSelectChat: (chatId: string) => void
  onDeleteChat: (chatId: string) => void
  isOpen: boolean
  onToggle: () => void
}

export default function Sidebar({
  chats,
  currentChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  isOpen,
}: SidebarProps) {
  if (!isOpen) return null

  return (
    <div className="w-80 glass border-r border-white/10 flex flex-col relative z-10">
      <div className="p-4 border-b border-white/10">
        <button
          onClick={onNewChat}
          className="w-full bg-blue-600/80 hover:bg-blue-600 text-white rounded-xl px-4 py-3 font-medium flex items-center justify-center transition-all hover:shadow-glow"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-5 h-5 mr-2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4.5v15m7.5-7.5h-15"
            />
          </svg>
          New Chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {chats.length === 0 ? (
          <div className="p-6 text-center text-gray-400">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/10 flex items-center justify-center">
              <span className="text-2xl">💬</span>
            </div>
            <p className="text-sm font-medium">No chats yet</p>
            <p className="text-xs mt-2 text-gray-500">Start a new conversation!</p>
          </div>
        ) : (
          <div className="p-2">
            {chats.map((chat) => (
              <div
                key={chat.id}
                className={`group relative rounded-xl mb-2 transition-all duration-300 ${
                  currentChatId === chat.id
                    ? 'glass-card shadow-glow'
                    : 'hover:glass-card hover:scale-[1.02]'
                }`}
              >
                <button
                  onClick={() => onSelectChat(chat.id)}
                  className="w-full text-left px-4 py-3 pr-12"
                >
                  <div className="font-medium text-sm text-white truncate">
                    {chat.title}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {new Date(chat.createdAt).toLocaleDateString()}
                  </div>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onDeleteChat(chat.id)
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Delete chat"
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
                      d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-700">
        <div className="text-xs text-gray-500 text-center">
          <div className="font-bold text-lg bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent mb-1">
            LankaAI
          </div>
          <div>Local AI Assistant</div>
        </div>
      </div>
    </div>
  )
}
