import type { ReactNode } from 'react'

import { EmbedContext } from './embedContext'
import { useEmbedBridge } from './useEmbedBridge'

/**
 * Stavlja vezu sa domaćinom na raspolaganje celoj aplikaciji.
 *
 * Postoji kao provajder, a ne kao hook koji svako zove sam, jer merenje visine
 * i prijem `init` poruke smeju da postoje **jednom** — više posmatrača slalo bi
 * domaćinu iste poruke u nizu.
 */
export function EmbedProvider({ children }: { children: ReactNode }) {
  const bridge = useEmbedBridge()
  return <EmbedContext value={bridge}>{children}</EmbedContext>
}
