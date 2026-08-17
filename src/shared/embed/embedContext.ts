import { createContext, use } from 'react'

import type { EmbedBridge } from './useEmbedBridge'

/**
 * Odvojeno od `EmbedProvider.tsx` da bi taj fajl izvozio samo komponentu —
 * mešanje komponenti i ostalih izvoza gasi Fast Refresh u razvoju.
 */
export const EmbedContext = createContext<EmbedBridge | null>(null)

export function useEmbed(): EmbedBridge {
  const bridge = use(EmbedContext)
  if (!bridge) throw new Error('useEmbed mora biti unutar <EmbedProvider>.')
  return bridge
}
