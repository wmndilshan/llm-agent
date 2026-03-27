import './globals.css'
import 'katex/dist/katex.min.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import MetaMaskBlocker from './metamask-blocker'
import ToastContainer from '@/components/ToastContainer'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'LankaAI - Your Local AI Assistant',
  description: 'Modern AI chat interface powered by Ollama',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Prevent MetaMask and other wallet extensions from injecting
              if (typeof window !== 'undefined') {
                Object.defineProperty(window, 'ethereum', {
                  value: undefined,
                  writable: false,
                  configurable: false
                });
              }
            `,
          }}
        />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        <MetaMaskBlocker />
        <ToastContainer />
        {children}
      </body>
    </html>
  )
}
