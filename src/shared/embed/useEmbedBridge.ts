import { useEffect, useMemo, useRef, useState } from 'react'

import {
  EMBED_CHANNEL,
  EMBED_PROTOCOL_VERSION,
  isInboundMessage,
  type InboundMessage,
  type OutboundMessage,
} from './protocol'

/**
 * Da li aplikacija radi unutar tuđeg okvira.
 *
 * Pristup `window.top` može da baci grešku kada su domeni različiti — a upravo
 * tada i jesmo ugrađeni, pa je `true` ispravan odgovor na izuzetak.
 */
export function isEmbedded(): boolean {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
}

/**
 * Domeni domaćina kojima smemo da šaljemo poruke.
 *
 * Postavlja se preko `VITE_EMBED_ORIGINS` (razdvojeno zarezom). Bez toga poruke
 * idu na `'*'`, što u produkciji **ne sme** — visina i broj polise bi bili
 * čitljivi bilo kom sajtu koji nas ugradi.
 */
function allowedOrigins(): string[] {
  const raw = import.meta.env.VITE_EMBED_ORIGINS as string | undefined
  return (raw ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export interface EmbedBridge {
  readonly embedded: boolean
  /** Podešavanja koja je domaćin poslao; `null` dok `init` ne stigne. */
  readonly config: InboundMessage | null
  readonly send: (message: OutboundMessage) => void
}

/**
 * Veza sa domaćinom: javlja visinu, prima podešavanja, šalje ishode.
 *
 * Visina se meri i šalje jer `iframe` ne ume sam da se prilagodi sadržaju —
 * bez toga domaćin dobija dupli skrol ili odsečeno dno.
 */
export function useEmbedBridge(): EmbedBridge {
  const embedded = useMemo(isEmbedded, [])
  const [config, setConfig] = useState<InboundMessage | null>(null)
  const lastHeight = useRef(0)

  const send = useMemo(() => {
    const origins = allowedOrigins()
    return (message: OutboundMessage) => {
      if (!embedded) return
      const targets = origins.length > 0 ? origins : ['*']
      for (const target of targets) {
        window.parent.postMessage(message, target)
      }
    }
  }, [embedded])

  // Prijava domaćinu + prijem podešavanja.
  useEffect(() => {
    if (!embedded) return

    const onMessage = (event: MessageEvent) => {
      const origins = allowedOrigins()
      // Prazan spisak znači razvojno okruženje; u produkciji je uvek popunjen.
      if (origins.length > 0 && !origins.includes(event.origin)) return
      if (isInboundMessage(event.data)) setConfig(event.data)
    }

    window.addEventListener('message', onMessage)
    send({ type: `${EMBED_CHANNEL}:ready`, version: EMBED_PROTOCOL_VERSION })
    return () => window.removeEventListener('message', onMessage)
  }, [embedded, send])

  // Javljanje visine na svaku promenu sadržaja.
  useEffect(() => {
    if (!embedded) return

    const report = () => {
      const height = Math.ceil(document.documentElement.scrollHeight)
      // Bez praga bi svaka animacija poslala desetine poruka.
      if (Math.abs(height - lastHeight.current) < 2) return
      lastHeight.current = height
      send({ type: `${EMBED_CHANNEL}:resize`, height })
    }

    const observer = new ResizeObserver(report)
    observer.observe(document.documentElement)
    report()
    return () => observer.disconnect()
  }, [embedded, send])

  return { embedded, config, send }
}
