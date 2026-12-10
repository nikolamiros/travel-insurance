/**
 * Dizajn tokeni preuzeti 1:1 iz prototipa (`Putno osiguranje.dc.html`, `:root`).
 *
 * Tint vrednosti namerno ostaju `color-mix()` izrazi umesto izračunatih heks
 * boja — tako promena akcentne boje i dalje povlači ceo sistem za sobom, što je
 * osobina koju je prototip imao preko `--accent-base` prop-a.
 */

/**
 * Generali crvena — `$color-brand-primary-01` iz SCSS-a postojećeg webshopa.
 * Prototip je koristio #B22F24, tamniju nijansu bez uporišta u brendu.
 */
export const ACCENT_DEFAULT = '#C21B17'

/** Akcentne boje ponuđene u prototipu kao opcije; prva je brend. */
export const ACCENT_PRESETS = [ACCENT_DEFAULT, '#16161A', '#1D5C4F', '#2C4C8C'] as const

export const palette = {
  accent: ACCENT_DEFAULT,
  accentFg: '#FFFFFF',
  bg: '#F4F4F2',
  surface: '#FFFFFF',
  surfaceSubtle: '#FBFBFA',
  lineStrong: '#E4E4E1',
  lineSoft: '#F2F2F0',
  lineMedium: '#EDEDEA',
  ink: '#16161A',
  ink2: '#45454C',
  ink3: '#6E6E76',
  ink4: '#8A8A84',
  ink5: '#A6A6A0',
  muted: 'rgba(22,22,26,.05)',
  muted2: 'rgba(22,22,26,.09)',
  danger: '#C0392B',
} as const

/** Tint sloj: akcenat umešan u površinu/tekst. */
export const tint = {
  bg: `color-mix(in oklab, ${palette.accent} 7%, ${palette.surface})`,
  line: `color-mix(in oklab, ${palette.accent} 28%, ${palette.surface})`,
  text: `color-mix(in oklab, ${palette.accent} 72%, ${palette.ink})`,
} as const

/**
 * Podloga za istaknuti paket (Premium) — isti gradijent kao izdata polisa.
 *
 * Pošto je akcentna, ona se sudara sa značenjem akcenta („izabrano"). Zato
 * izbor **ne sme** da se saopštava samo bojom: kartice nose i izričitu oznaku
 * „Izabrano" sa kvačicom. To je ujedno i zahtev pristupačnosti (WCAG 1.4.1) —
 * stanje mora da bude čitljivo i bez razlikovanja boja.
 */
export const featureSurface = {
  bg: `linear-gradient(152deg, color-mix(in oklab, ${palette.accent} 92%, #000) 0%, ${palette.accent} 55%, color-mix(in oklab, ${palette.accent} 82%, #FFF) 100%)`,
  fg: '#FFFFFF',
} as const

export const shadows = {
  card: '0 1px 2px rgba(22,22,26,.05), 0 8px 24px -12px rgba(22,22,26,.14)',
  pop: '0 18px 44px -16px rgba(22,22,26,.32)',
  aside: '0 1px 2px rgba(22,22,26,.05), 0 18px 40px -20px rgba(22,22,26,.22)',
  selected: `0 2px 4px color-mix(in oklab, ${palette.accent} 12%, transparent), 0 14px 30px -14px color-mix(in oklab, ${palette.accent} 45%, transparent)`,
  cta: `0 12px 26px -12px color-mix(in oklab, ${palette.accent} 72%, transparent)`,
} as const

/** Radiusi po ulozi — prototip koristi izrazito velike, iOS-orijentisane vrednosti. */
export const radius = {
  chip: 12,
  field: 14,
  card: 18,
  panel: 20,
  aside: 22,
  sheet: 26,
  pill: 999,
} as const

/** Krive kretanja iz prototipa. */
export const easing = {
  standard: 'cubic-bezier(.2,.8,.2,1)',
  enter: 'cubic-bezier(.22,.85,.28,1)',
  pop: 'cubic-bezier(.2,.9,.2,1)',
  shake: 'cubic-bezier(.36,.07,.19,.97)',
} as const

/** Granica na kojoj prototip prelazi na dvokolonski desktop raspored. */
export const DESKTOP_BREAKPOINT = 900

/**
 * Najviša padajuća lista: šest redova od 48px i deo sedmog — presečen red kaže
 * da lista ide dalje. Polje zemlje iz ovoga računa koliko mesta treba ispod sebe.
 */
export const LIST_POPUP_MAX_HEIGHT = 318

/** Razmak između polja i liste otvorene ispod njega. */
export const LIST_POPUP_GAP = 6

/**
 * Prored za tekst koji prelama u više redova (opisi, napomene, uslovi).
 * Podrazumevani prored u temi je tesan jer služi jednorednim oznakama;
 * pasusi bez ovoga deluju zbijeno.
 */
export const LINE_HEIGHT_PROSE = 1.4
