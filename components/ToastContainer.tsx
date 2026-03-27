'use client'

import { useEffect, useState } from 'react'

interface Toast {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
}

let toastId = 0
const toastCallbacks: ((toast: Toast) => void)[] = []

export const showToast = (message: string, type: Toast['type'] = 'info') => {
  const toast: Toast = {
    id: toastId++,
    message,
    type,
  }
  toastCallbacks.forEach(cb => cb(toast))
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    const callback = (toast: Toast) => {
      setToasts(prev => [...prev, toast])
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== toast.id))
      }, 3000)
    }
    toastCallbacks.push(callback)
    return () => {
      const idx = toastCallbacks.indexOf(callback)
      if (idx > -1) toastCallbacks.splice(idx, 1)
    }
  }, [])

  return (
    <div className="fixed top-4 right-4 z-[100] space-y-2">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`flex items-center space-x-3 px-4 py-3 rounded-lg shadow-lg border animate-slide-in ${
            toast.type === 'success'
              ? 'bg-green-500/20 border-green-500 text-green-400'
              : toast.type === 'error'
              ? 'bg-red-500/20 border-red-500 text-red-400'
              : 'bg-blue-500/20 border-blue-500 text-blue-400'
          }`}
        >
          <span className="text-xl">
            {toast.type === 'success' ? '✓' : toast.type === 'error' ? '✕' : 'ℹ'}
          </span>
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      ))}
    </div>
  )
}
