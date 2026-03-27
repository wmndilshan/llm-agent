'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  // Filter out MetaMask and browser extension errors
  const isExtensionError = error.message.includes('MetaMask') || 
                          error.message.includes('chrome-extension') ||
                          error.stack?.includes('chrome-extension')

  if (isExtensionError) {
    // Silently ignore browser extension errors
    return null
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-lanka-darker">
      <div className="text-center max-w-md px-4">
        <h2 className="text-2xl font-bold text-white mb-4">Something went wrong!</h2>
        <p className="text-gray-400 mb-6">{error.message}</p>
        <button
          onClick={reset}
          className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white px-6 py-3 rounded-xl font-semibold transition-all"
        >
          Try again
        </button>
      </div>
    </div>
  )
}
