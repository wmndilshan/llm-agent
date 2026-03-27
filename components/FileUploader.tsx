'use client'

import { useState } from 'react'

interface PDFDocument {
  id: string
  filename: string
  pages: number
  chunks: string[]
  uploadedAt: Date
}

interface FileUploaderProps {
  onFileUploaded: (doc: PDFDocument) => void
}

export default function FileUploader({ onFileUploaded }: FileUploaderProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)

  const handleFile = async (file: File) => {
    if (file.type !== 'application/pdf') {
      alert('Please upload a PDF file')
      return
    }

    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload-pdf', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (data.success) {
        const doc: PDFDocument = {
          id: Date.now().toString(),
          filename: data.filename,
          pages: data.pages,
          chunks: data.chunks,
          uploadedAt: new Date(),
        }
        onFileUploaded(doc)
      } else {
        alert('Failed to upload PDF')
      }
    } catch (error) {
      console.error('Upload error:', error)
      alert('Error uploading file')
    } finally {
      setIsUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  return (
    <div
      className={`relative border-2 border-dashed rounded-2xl p-8 transition-all duration-300 ${
        dragActive
          ? 'border-blue-500 glass-card shadow-glow scale-105'
          : 'border-white/20 glass-card hover:border-white/30 hover:shadow-glow'
      }`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      <input
        type="file"
        id="pdf-upload"
        accept=".pdf"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        className="hidden"
        disabled={isUploading}
      />

      <label
        htmlFor="pdf-upload"
        className="flex flex-col items-center cursor-pointer"
      >
        {isUploading ? (
          <>
            <div className="relative w-16 h-16 mb-4">
              <div className="absolute inset-0 rounded-full border-4 border-blue-500/20"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-blue-500 animate-spin"></div>
            </div>
            <p className="text-sm text-gray-300 font-medium">Processing PDF...</p>
          </>
        ) : (
          <>
            <div className="w-16 h-16 mb-4 rounded-2xl bg-blue-600/80 flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-8 h-8 text-white"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                />
              </svg>
            </div>
            <p className="text-sm text-gray-200 mb-2">
              <span className="font-semibold text-blue-400">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-gray-400">PDF files only</p>
          </>
        )}
      </label>
    </div>
  )
}
