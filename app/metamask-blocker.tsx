'use client'

import { useEffect } from 'react'

export default function MetaMaskBlocker() {
  useEffect(() => {
    // Block MetaMask and other wallet extensions from interfering
    if (typeof window !== 'undefined') {
      try {
        // Prevent ethereum provider injection
        Object.defineProperty(window, 'ethereum', {
          get() {
            return undefined
          },
          set() {
            // Ignore attempts to set ethereum
          },
          configurable: false,
        })

        // Also block common wallet properties
        const walletProps = ['web3', 'solana', 'phantom', 'coinbaseWalletExtension']
        walletProps.forEach((prop) => {
          try {
            Object.defineProperty(window, prop, {
              get() {
                return undefined
              },
              set() {},
              configurable: false,
            })
          } catch (e) {
            // Property might already be defined
          }
        })
      } catch (e) {
        console.warn('Could not block wallet extensions:', e)
      }
    }
  }, [])

  return null
}
