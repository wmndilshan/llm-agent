'use client'

interface PDFDocument {
  id: string
  filename: string
  pages: number
  chunks: string[]
  uploadedAt: Date
}

interface DocumentListProps {
  documents: PDFDocument[]
  onRemoveDocument: (id: string) => void
  onSelectDocument: (doc: PDFDocument) => void
  selectedDocId?: string
}

export default function DocumentList({
  documents,
  onRemoveDocument,
  onSelectDocument,
  selectedDocId,
}: DocumentListProps) {
  if (documents.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <div className="glass-card p-6 rounded-2xl inline-block">
          <span className="text-3xl mb-2 block animate-float">📄</span>
          <p className="text-sm">No documents uploaded</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {documents.map((doc) => (
        <div
          key={doc.id}
          className={`group p-4 rounded-2xl border transition-all duration-300 cursor-pointer hover:scale-[1.02] ${
            selectedDocId === doc.id
              ? 'glass-card border-blue-500/50 shadow-glow'
              : 'glass-card border-white/10 hover:border-white/20'
          }`}
          onClick={() => onSelectDocument(doc)}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-5 h-5 text-red-400 flex-shrink-0"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                  />
                </svg>
                <h3 className="text-sm font-medium text-white truncate">
                  {doc.filename}
                </h3>
              </div>
              <div className="mt-1 flex items-center space-x-4 text-xs text-gray-400">
                <span>{doc.pages} pages</span>
                <span>{doc.chunks.length} chunks</span>
                <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onRemoveDocument(doc.id)
              }}
              className="ml-2 p-2 glass-card rounded-xl text-gray-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110 hover:shadow-glow"
              title="Remove document"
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
