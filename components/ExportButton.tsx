'use client'

import { useState } from 'react'
import jsPDF from 'jspdf'

interface ExportButtonProps {
  chatMessages: Array<{
    role: string
    content: string
  }>
  chatTitle?: string
}

export default function ExportButton({ chatMessages, chatTitle }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false)

  const generateHTML = () => {
    let html = `<h1>${chatTitle || 'LankaAI Conversation'}</h1>\n\n`

    chatMessages.forEach((msg) => {
      const role = msg.role === 'user' ? 'You' : 'LankaAI'
      html += `<div class="message">\n`
      html += `<h3>${role}</h3>\n`
      
      // Convert markdown-like content to HTML
      const content = msg.content
        .replace(/```(\w+)?\n([\s\S]+?)```/g, '<pre><code>$2</code></pre>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/^### (.*$)/gm, '<h3>$1</h3>')
        .replace(/^## (.*$)/gm, '<h2>$1</h2>')
        .replace(/^# (.*$)/gm, '<h1>$1</h1>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>')
      
      html += `<p>${content}</p>\n`
      html += `</div>\n<div class="page-break"></div>\n\n`
    })

    return html
  }

  const handleExport = async () => {
    if (chatMessages.length === 0) {
      alert('No messages to export')
      return
    }

    setIsExporting(true)

    try {
      const html = generateHTML()

      const response = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html,
          filename: `${chatTitle || 'chat'}-${Date.now()}.pdf`,
        }),
      })

      const data = await response.json()

      if (data.success) {
        // Create a blob and download
        const blob = new Blob([data.html], { type: 'text/html' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${chatTitle || 'chat'}-${Date.now()}.html`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)

        // Also offer PDF export using browser print
        const printWindow = window.open('', '_blank')
        if (printWindow) {
          printWindow.document.write(data.html)
          printWindow.document.close()
          setTimeout(() => {
            printWindow.print()
          }, 500)
        }
      }
    } catch (error) {
      console.error('Export error:', error)
      alert('Failed to export chat')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={isExporting || chatMessages.length === 0}
      className="p-2 glass-card hover:shadow-glow rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-110"
      title="Export chat as PDF"
    >
      {isExporting ? (
        <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : (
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
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
          />
        </svg>
      )}
    </button>
  )
}
