import { describe, expect, it } from 'vitest'

import { EMBED_CHANNEL, EMBED_PROTOCOL_VERSION, isInboundMessage } from './protocol'

/**
 * Protokol je ugovor sa tri tuđe aplikacije (Webis, webshop, eVP) koje se ne
 * ažuriraju kad i mi. Zato se ovde proverava sam oblik poruka: promena naziva
 * ili verzije mora da bude svesna odluka, a ne posledica preimenovanja.
 */

describe('ugovor o ugrađivanju', () => {
  it('naziv kanala i verzija se ne menjaju slučajno', () => {
    expect(EMBED_CHANNEL).toBe('putno-osiguranje')
    expect(EMBED_PROTOCOL_VERSION).toBe(1)
  })

  it('prihvata `init` poruku sa našim prefiksom', () => {
    expect(isInboundMessage({ type: `${EMBED_CHANNEL}:init` })).toBe(true)
  })

  it('odbija tuđi `postMessage` saobraćaj', () => {
    // Domaćini imaju i svoje poruke — bez prefiksa bismo hvatali njihove.
    expect(isInboundMessage({ type: 'init' })).toBe(false)
    expect(isInboundMessage({ type: 'webpackHotUpdate' })).toBe(false)
    expect(isInboundMessage('putno-osiguranje:init')).toBe(false)
    expect(isInboundMessage(null)).toBe(false)
  })
})
