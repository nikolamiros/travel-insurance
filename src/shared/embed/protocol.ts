/**
 * Ugovor između ove aplikacije i domaćina koji je ugrađuje.
 *
 * Aplikacija se učitava u više okruženja — Webis (interni alat za agente),
 * webshop (radi ga druga firma), eVP (portal za banke) kao `<iframe>`, i u
 * mobilnim aplikacijama kao `WebView`. Zato komunikacija ide isključivo preko
 * `postMessage`: nijedno okruženje ne deli JavaScript kontekst sa nama.
 *
 * **Zašto prefiks u nazivu poruke:** domaćin ima i svoj `postMessage` saobraćaj.
 * Bez prefiksa bismo hvatali tuđe poruke i obrnuto.
 *
 * **Verzija:** domaćini se ažuriraju svojim tempom, a webshop radi druga firma.
 * `version` u `ready` poruci im omogućava da otkriju neusklađenost umesto da
 * tiho prestanu da rade.
 */

export const EMBED_PROTOCOL_VERSION = 1

/** Prefiks svih poruka — bira se jednom i ne menja se bez podizanja verzije. */
export const EMBED_CHANNEL = 'putno-osiguranje'

/** Poruke koje aplikacija šalje domaćinu. */
export type OutboundMessage =
  /** Aplikacija je podignuta i spremna da primi `init`. */
  | { type: `${typeof EMBED_CHANNEL}:ready`; version: number }
  /** Visina sadržaja u pikselima — domaćin njome podešava visinu `iframe`-a. */
  | { type: `${typeof EMBED_CHANNEL}:resize`; height: number }
  /** Polisa je izdata. Domaćin može da zatvori prozor ili osveži svoj prikaz. */
  | { type: `${typeof EMBED_CHANNEL}:completed`; policyNumber: string }
  /**
   * Traži se izlazak iz okvira — 3-D Secure potvrda ne sme da se otvori unutar
   * `iframe`-a jer je banke blokiraju `X-Frame-Options` zaglavljem.
   */
  | { type: `${typeof EMBED_CHANNEL}:navigate`; url: string; target: 'top' | 'blank' }

/** Poruke koje domaćin šalje aplikaciji. */
export type InboundMessage = {
  type: `${typeof EMBED_CHANNEL}:init`
  /** Akcentna boja domaćina, npr. `#C21B17`. */
  accent?: string
  /** Podaci koje domaćin već zna o korisniku; popunjavaju formu unapred. */
  prefill?: { email?: string; phone?: string }
}

export function isInboundMessage(data: unknown): data is InboundMessage {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as { type?: unknown }).type === `${EMBED_CHANNEL}:init`
  )
}
