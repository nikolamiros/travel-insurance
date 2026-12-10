import { createTheme, alpha } from '@mui/material/styles'
import { drawerClasses } from '@mui/material/Drawer'
// Otvara `MuiPickers*` komponente za podešavanje kroz temu.
import type {} from '@mui/x-date-pickers/themeAugmentation'
import {
  easing,
  palette,
  radius,
  shadows,
  tint,
  DESKTOP_BREAKPOINT,
  LINE_HEIGHT_PROSE,
  LIST_POPUP_GAP,
  LIST_POPUP_MAX_HEIGHT,
} from './tokens'

/*
  Jedan izgled za sve padajuće liste — izbor iz `Dropdown`-a (MUI `Menu`) i
  pretragu zemalja (`Autocomplete`). Tema gasi senku na `Paper`-u, pa je lista
  zemalja bila ravna bela površina preko bele kartice: delovala je kao deo
  strane koji se pokvario, a ne kao nešto što lebdi iznad nje.
*/
const listPopup = {
  border: `1px solid ${palette.lineMedium}`,
  borderRadius: radius.field,
  boxShadow: shadows.pop,
}

const listOption = {
  minHeight: 48,
  borderRadius: radius.field - 4,
  padding: '12px',
}

const listOptionActive = { backgroundColor: palette.muted }

// Izabrana stavka je istaknuta podlogom i težinom, ne samo bojom (WCAG 1.4.1).
const listOptionSelected = { backgroundColor: tint.bg, fontWeight: 600 }

/**
 * MUI se ovde koristi zbog ponašanja i pristupačnosti, ne zbog izgleda.
 * Tema u potpunosti potiskuje Material podrazumevane vrednosti kako bi
 * reprodukovala vizuelni jezik prototipa (iOS-oliki: veliki radiusi, tesan
 * letter-spacing, meke senke, bez ripple efekta i bez VELIKIH SLOVA).
 */

declare module '@mui/material/styles' {
  interface Palette {
    surfaceSubtle: string
    line: { strong: string; medium: string; soft: string }
    ink: { 2: string; 3: string; 4: string; 5: string }
    tint: { bg: string; line: string; text: string }
    muted: { soft: string; strong: string }
  }
  interface PaletteOptions {
    surfaceSubtle?: string
    line?: { strong: string; medium: string; soft: string }
    ink?: { 2: string; 3: string; 4: string; 5: string }
    tint?: { bg: string; line: string; text: string }
    muted?: { soft: string; strong: string }
  }

  interface Theme {
    layer: typeof shadows
    radius: typeof radius
    easing: typeof easing
  }
  interface ThemeOptions {
    layer?: typeof shadows
    radius?: typeof radius
    easing?: typeof easing
  }

  interface TypographyVariants {
    /** Sekcijska oznaka: 12px, VERZAL, široki razmak — „PRVI DAN PUTOVANJA". */
    sectionLabel: React.CSSProperties
    /** Glavni iznos ekrana — ukupna cena u rezimeu. */
    amountLg: React.CSSProperties
    /** Prateći iznos — lepljivo podnožje, plaćanje, uplatnica, cena paketa. */
    amountMd: React.CSSProperties
    /** Iznos u zaglavlju, uz ostali tekst reda. */
    amountSm: React.CSSProperties
    /** Sitna meta-oznaka: pravne napomene, oznake polja na uplatnici. */
    micro: React.CSSProperties
  }
  interface TypographyVariantsOptions {
    sectionLabel?: React.CSSProperties
    amountLg?: React.CSSProperties
    amountMd?: React.CSSProperties
    amountSm?: React.CSSProperties
    micro?: React.CSSProperties
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    sectionLabel: true
    amountLg: true
    amountMd: true
    amountSm: true
    micro: true
  }
}

/**
 * Inter je uvek prvi — aplikacija mora da izgleda isto na Windows-u, Mac-u i
 * Androidu. Prototip je vodio sistemskim fontom (SF Pro), pa je dizajn zapravo
 * bio drugačiji na svakoj platformi: Segoe UI na Windows-u, Roboto na Androidu.
 * Sistemska pisma ostaju samo kao rezerva ako Inter ne stigne.
 */
const fontFamily = [
  '"Inter Variable"',
  'Inter',
  'system-ui',
  '-apple-system',
  '"Segoe UI"',
  'Roboto',
  'sans-serif',
].join(', ')

/**
 * Stanja okvira polja — jedan skup pravila za oba tipa polja u aplikaciji.
 *
 * MUI ima dve odvojene komponente sa istim izgledom: `MuiOutlinedInput` za
 * obična polja i `MuiPickersOutlinedInput` za polje datuma. Bez zajedničke
 * definicije se razilaze — kalendar je imao crn hover, a ostala polja topao.
 *
 * `&&` je obavezno: MUI-jeva pravila ciljaju `…-notchedOutline`, što je
 * specifičnije od `& fieldset`, pa naša bez udvajanja **tiho ne rade**. Tako je
 * hover ostajao crn (`text.primary`), a nedostupno polje tamnije od aktivnog
 * (`action.disabled`). Nedostupno stoji poslednje da nadjača hover.
 */
function outlinedFieldStates(outlineClass: string) {
  return {
    borderRadius: radius.field,
    backgroundColor: palette.surfaceSubtle,
    minHeight: 52,
    // 16px sprečava auto-zoom na iOS-u pri fokusiranju polja.
    fontSize: 16,
    [`& .${outlineClass}`]: { borderWidth: 1.5, borderColor: palette.lineStrong },
    [`&&:hover .${outlineClass}`]: { borderColor: tint.line },
    /*
      Fokus je neutralan, ne brend: Generali crvena i boja greške su skoro ista
      nijansa, pa je polje u kom se kuca izgledalo kao polje sa greškom. Crn
      okvir je bio pretvrd za polje u kom korisnik provodi najviše vremena —
      srednje siva ivica (3:1 prema podlozi, WCAG 1.4.11) i mek oreol kažu
      „ovde se kuca" bez naglaska.
    */
    [`&&.Mui-focused .${outlineClass}`]: { borderWidth: 1.5, borderColor: palette.ink4 },
    '&.Mui-focused': { boxShadow: `0 0 0 4px ${palette.muted}` },
    transition: 'box-shadow .15s ease',
    // Jedan stepen tiše od aktivnog polja — dovoljno da se povuče, a da i dalje
    // izgleda kao polje, a ne kao nedovršen element.
    [`&&.Mui-disabled .${outlineClass}`]: { borderColor: palette.lineMedium },
    '&.Mui-disabled': { backgroundColor: palette.surfaceSubtle },
    /*
      Greška nadjačava i prelaz mišem i fokus: pravila iznad su jača od MUI-jevog
      za grešku, pa je polje sa greškom gubilo crveni okvir baš dok se ispravlja.
    */
    [`&&&.Mui-error .${outlineClass}`]: { borderColor: palette.danger },
  }
}

export const theme = createTheme({
  cssVariables: true,

  breakpoints: {
    // `md` je poravnat sa granicom na kojoj prototip prelazi na dvokolonski raspored.
    values: { xs: 0, sm: 600, md: DESKTOP_BREAKPOINT, lg: 1200, xl: 1536 },
  },

  shape: { borderRadius: radius.field },

  layer: shadows,
  radius,
  easing,

  palette: {
    mode: 'light',
    primary: { main: palette.accent, contrastText: palette.accentFg },
    error: { main: palette.danger },
    background: { default: palette.bg, paper: palette.surface },
    text: {
      primary: palette.ink,
      secondary: palette.ink2,
      disabled: palette.ink5,
    },
    divider: palette.lineStrong,
    surfaceSubtle: palette.surfaceSubtle,
    line: {
      strong: palette.lineStrong,
      medium: palette.lineMedium,
      soft: palette.lineSoft,
    },
    ink: { 2: palette.ink2, 3: palette.ink3, 4: palette.ink4, 5: palette.ink5 },
    tint: { bg: tint.bg, line: tint.line, text: tint.text },
    muted: { soft: palette.muted, strong: palette.muted2 },
  },

  typography: {
    fontFamily,
    // Prototip nigde ne koristi VELIKA SLOVA na dugmadima — Material default se gasi.
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '-0.015em' },

    /**
     * Skala je doslovno prepisana iz prototipa — bez korektivnih faktora.
     *
     * Prototip u `<head>` deklariše Inter (Google Fonts), pa su ovo vrednosti
     * koje on stvarno renderuje na Windows-u i Androidu. Na macOS-u njegov font
     * stack ima `-apple-system` ispred Inter-a, pa tamo render preuzima SF Pro i
     * sve deluje sitnije: SF Pro ima 7.5% manji x-height od Inter-a i 7.2% uže
     * reči (izmereno na `SFNS.ttf` vs `inter-latin-wght-normal.woff2`).
     *
     * Skalu vodi deklarisani font, ne ta macOS slučajnost. Ranija verzija je
     * naslove smanjivala ~6% da bi se poklopili sa SF Pro renderom, čime je
     * ispravljala razliku koja nikad nije bila dizajnerska namera.
     */
    h1: {
      fontSize: 29,
      fontWeight: 700,
      lineHeight: 1.1,
      letterSpacing: '-0.032em',
      [`@media (min-width:${DESKTOP_BREAKPOINT}px)`]: { fontSize: 34 },
    },
    /**
     * Pitanje koraka — „Kada putujete?", „Izaberite nivo pokrića". Najveći tekst
     * na ekranu posle iznosa: obrazac vodi razgovor, pa pitanje nosi hijerarhiju,
     * a ne naziv aplikacije u zaglavlju.
     */
    h2: {
      fontSize: 24,
      fontWeight: 700,
      lineHeight: 1.12,
      letterSpacing: '-0.035em',
      [`@media (min-width:${DESKTOP_BREAKPOINT}px)`]: { fontSize: 28 },
    },
    /** Naslov kartice ili modala — naziv paketa, naslov lista za plaćanje. */
    h3: { fontSize: 21, fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.025em' },
    /** Naslov reda u listi izbora — naziv zone, naziv dodatka. */
    h4: { fontSize: 17, fontWeight: 600, lineHeight: 1.18, letterSpacing: '-0.02em' },

    /**
     * Prored je namerno tesan. Prototip je za jednorednе oznake i vrednosti
     * puštao podrazumevani `normal` (~1.2), a 1.35–1.45 postavljao samo tamo gde
     * tekst prelama u više redova. Kada se veći prored stavi svuda, svaki red
     * naraste ~15% i stranica deluje razvučeno.
     *
     * Višeredni opisi zato traže `LINE_HEIGHT_PROSE` na mestu upotrebe.
     */
    subtitle1: { fontSize: 15, fontWeight: 600, lineHeight: 1.2, letterSpacing: '-0.015em' },
    subtitle2: { fontSize: 13, fontWeight: 600, lineHeight: 1.25, letterSpacing: '-0.01em' },

    /** Uvodni pasus ispod naslova ekrana — prototip ga na desktopu diže na 16px. */
    body1: {
      fontSize: 15,
      lineHeight: 1.45,
      letterSpacing: '-0.01em',
      [`@media (min-width:${DESKTOP_BREAKPOINT}px)`]: { fontSize: 16 },
    },
    body2: { fontSize: 14, lineHeight: 1.2, letterSpacing: '-0.01em' },
    caption: { fontSize: 12, lineHeight: 1.25, letterSpacing: '-0.005em' },

    /*
      Oznaka grupe kontrola, u rečeničnom obliku. Verzal sa razmaknutim slovima
      je na prvom koraku stajao osam puta i davao ekranu ton administrativnog
      obrasca; uz to se „POČETAK OSIGURANJA" i „STAROSNA GRUPA" na 12px čitaju
      teže od istih reči malim slovima, a kvačice na Č i Š se gube. Od lebdeće oznake polja se i dalje razlikuje
      položajem (iznad grupe, ne u okviru) i debljinom.
    */
    sectionLabel: {
      fontSize: 13,
      fontWeight: 600,
      lineHeight: 1.25,
      letterSpacing: '-0.01em',
    },
    /**
     * Iznosi imaju tri nivoa umesto slobodne veličine po pozivu.
     *
     * Ranija `amount` varijanta nije zadavala `fontSize`, pa je 6 od 7 mesta
     * moralo da ga dopiše kroz `sx` — vrednosti su se razišle na 16/19/20/21/28.
     * Bliski 19, 20 i 21 su spojeni u jedan nivo; razlika nije bila namerna.
     */
    amountLg: {
      fontSize: 28,
      fontWeight: 700,
      lineHeight: 1.15,
      letterSpacing: '-0.035em',
      fontVariantNumeric: 'tabular-nums',
    },
    amountMd: {
      fontSize: 20,
      fontWeight: 700,
      lineHeight: 1.2,
      letterSpacing: '-0.03em',
      fontVariantNumeric: 'tabular-nums',
    },
    amountSm: {
      fontSize: 16,
      fontWeight: 700,
      lineHeight: 1.2,
      letterSpacing: '-0.03em',
      fontVariantNumeric: 'tabular-nums',
    },

    /** Dno skale: oznake polja na uplatnici, pravne napomene. */
    micro: {
      fontSize: 11,
      fontWeight: 600,
      lineHeight: 1.25,
      letterSpacing: '0.04em',
    },
  },

  components: {
    /**
     * Bez ovoga MUI nepoznate varijante renderuje kao `<span>`, pa je svako
     * mesto sa iznosom moralo da dopiše `display: 'block'`. Mapiranje to rešava
     * jednom i daje ispravan semantički element.
     */
    MuiTypography: {
      defaultProps: {
        variantMapping: {
          h1: 'h1',
          h2: 'h2',
          h3: 'h3',
          h4: 'h4',
          /*
            MUI ih podrazumevano renderuje kao `<h6>`, pa je svaki opis ispod
            kartice bio naslov — čitač ekrana je u spisku naslova nudio desetine
            redova poput „Sve zemlje osim SAD, Kanade i Japana".
          */
          subtitle1: 'p',
          subtitle2: 'p',
          sectionLabel: 'span',
          amountLg: 'p',
          amountMd: 'p',
          amountSm: 'p',
          micro: 'span',
        },
      },
    },

    MuiCssBaseline: {
      styleOverrides: {
        ':root': { colorScheme: 'light' },
        '*': { WebkitTapHighlightColor: 'transparent' },
        body: {
          WebkitFontSmoothing: 'antialiased',
          // Bez lažnog podebljanja — promenljivi font pokriva ceo raspon 100–900.
          fontSynthesis: 'none',
        },
        // Prototip gasi podrazumevani outline i vraća debeo, vidljiv focus ring.
        ':focus-visible': {
          outline: `2.5px solid ${palette.accent}`,
          outlineOffset: 2,
        },
        // Animacije prelaza preuzete iz prototipa.
        '@keyframes inFwd': {
          from: { opacity: 0, transform: 'translate3d(18px,0,0)' },
          to: { opacity: 1, transform: 'none' },
        },
        '@keyframes inBack': {
          from: { opacity: 0, transform: 'translate3d(-18px,0,0)' },
          to: { opacity: 1, transform: 'none' },
        },
        '@keyframes drop': {
          from: { opacity: 0, transform: 'translateY(-8px) scale(.99)' },
          to: { opacity: 1, transform: 'none' },
        },
        '@keyframes rise': {
          from: { opacity: 0, transform: 'translateY(10px)' },
          to: { opacity: 1, transform: 'none' },
        },
        '@keyframes ping': {
          '0%': { transform: 'scale(1)', opacity: 0.5 },
          '70%, 100%': { transform: 'scale(2.6)', opacity: 0 },
        },
        '@keyframes pop': {
          '0%': { transform: 'scale(.7)', opacity: 0 },
          '60%': { transform: 'scale(1.06)' },
          '100%': { transform: 'scale(1)', opacity: 1 },
        },
        '@keyframes shake': {
          '10%, 90%': { transform: 'translateX(-1px)' },
          '30%, 70%': { transform: 'translateX(2px)' },
          '50%': { transform: 'translateX(-2px)' },
        },
        '@keyframes sheen': {
          from: { transform: 'translateX(-120%) skewX(-18deg)' },
          to: { transform: 'translateX(320%) skewX(-18deg)' },
        },
        '@media (prefers-reduced-motion: reduce)': {
          '*': {
            animationDuration: '0.01ms !important',
            transitionDuration: '0.01ms !important',
          },
        },
      },
    },

    // Ripple je najprepoznatljiviji Material potpis — gasi se globalno.
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
    },

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: radius.field, transition: `all .18s ease` },
        sizeLarge: { minHeight: 56, fontSize: 17, borderRadius: 16 },
      },
      // v9 je razdvojio `containedPrimary` na `contained` + `colorPrimary`,
      // pa se kombinacija izražava preko `variants`.
      variants: [
        {
          props: { variant: 'contained', color: 'primary' },
          style: { boxShadow: shadows.cta, '&:hover': { boxShadow: shadows.cta } },
        },
      ],
    },

    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none' },
        rounded: { borderRadius: radius.panel },
      },
    },

    MuiTextField: {
      defaultProps: { variant: 'outlined', fullWidth: true },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: outlinedFieldStates('MuiOutlinedInput-notchedOutline'),
        input: {
          padding: '14px 16px',
          /*
            Hrom popunjava ime, mejl i telefon svojom žutom podlogom, koja se uz
            `surfaceSubtle` vidi kao kvar. `background` se na `:-webkit-autofill`
            ne može nadjačati — samo unutrašnja senka.
          */
          '&:-webkit-autofill': {
            borderRadius: 'inherit',
            WebkitBoxShadow: `0 0 0 100px ${palette.surfaceSubtle} inset`,
            WebkitTextFillColor: palette.ink,
          },
        },
      },
    },

    /**
     * Lebdeća oznaka: naziv polja stoji u polju dok je prazno, a na fokus se
     * penje na okvir.
     *
     * Time nestaje red iznad polja (oznaka + razmak, ~22px po polju), pa je
     * obrazac na telefonu kraći za ceo ekran, a dodirna meta ostaje ista.
     * Uzgredna dobit: verzal sada znači isključivo „naslov sekcije", pa se
     * „ADRESA STANOVANJA" više ne takmiči sa „IME".
     *
     * Pomeraj je poravnat sa unosom (`padding-left: 16px`); MUI podrazumeva 14px
     * pa bi oznaka i tekst stajali u različitim kolonama.
     */
    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: 16,
          color: palette.ink4,
          transform: 'translate(16px, 15px) scale(1)',
          '&.Mui-focused': { color: palette.ink3 },
          '&.Mui-error': { color: palette.danger },
          '&.Mui-disabled': { color: palette.ink5 },
          '&.MuiInputLabel-shrink': {
            fontWeight: 600,
            letterSpacing: '0.01em',
            transform: 'translate(15px, -9px) scale(0.75)',
          },
        },
      },
    },

    // Polje datuma iz `@mui/x-date-pickers` — druga komponenta, isti izgled.
    MuiPickersOutlinedInput: {
      styleOverrides: {
        root: outlinedFieldStates('MuiPickersOutlinedInput-notchedOutline'),
      },
    },

    /**
     * Padajuće liste sa dugim stavkama.
     *
     * MUI podrazumevano ne prelama tekst stavke, pa svrha putovanja poput
     * „Poslovno-učešće u građevinskim radovima" na telefonu ispadne iz ekrana.
     * Prelamanje se uključuje ovde da važi za svaku listu, a ne samo za onu na
     * kojoj je problem primećen.
     */
    MuiMenu: {
      styleOverrides: {
        paper: {
          ...listPopup,
          marginTop: LIST_POPUP_GAP,
          // Meni živi u portalu, pa sam po sebi ne zna za širinu ekrana.
          maxWidth: 'calc(100vw - 32px)',
        },
        list: { padding: 6 },
      },
    },

    MuiAutocomplete: {
      styleOverrides: {
        // Margina sa obe strane: razmak važi i kad lista mora da se otvori iznad.
        paper: { ...listPopup, margin: `${LIST_POPUP_GAP}px 0` },
        listbox: {
          padding: 6,
          maxHeight: `min(40vh, ${LIST_POPUP_MAX_HEIGHT}px)`,
          /*
            MUI stilove stavke piše ugnežđeno u listi, pa ih nadjačava samo
            pravilo iste dubine — `option` ključ u temi bi tiho izgubio.
          */
          '& .MuiAutocomplete-option': listOption,
          '& .MuiAutocomplete-option.Mui-focused': listOptionActive,
          '& .MuiAutocomplete-option[aria-selected="true"], & .MuiAutocomplete-option[aria-selected="true"].Mui-focused':
            listOptionSelected,
        },
        noOptions: { padding: '14px 16px', color: palette.ink3, lineHeight: LINE_HEIGHT_PROSE },
      },
    },

    MuiMenuItem: {
      styleOverrides: {
        root: {
          whiteSpace: 'normal',
          lineHeight: LINE_HEIGHT_PROSE,
          // 48px je najmanja udobna dodirna meta; duže stavke rastu preko toga.
          ...listOption,
          '&:hover, &.Mui-focusVisible': listOptionActive,
          '&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible':
            listOptionSelected,
        },
      },
    },

    MuiSelect: {
      styleOverrides: {
        // Izabrana vrednost prelama umesto da se seče — na uskom ekranu je bolje
        // videti dva reda nego „Turistički sa skijanjem i dodatn…".
        select: {
          whiteSpace: 'normal',
          textOverflow: 'clip',
        },
      },
    },

    /*
      Jedan izgled poruke ispod polja, za sva polja.
      Greška je istaknuta debljinom — ranije su neka mesta dopisivala `fontSize`
      i `fontWeight` u `sx`, pa je „Izaberite datum" bilo vidno sitnije od
      „Izaberite trajanje" u istoj sekciji.
    */
    MuiFormHelperText: {
      styleOverrides: {
        root: {
          marginLeft: 0,
          marginTop: 6,
          fontSize: 12.5,
          lineHeight: 1.35,
          letterSpacing: '-0.01em',
          '&.Mui-error': { fontWeight: 600 },
        },
      },
    },

    MuiToggleButtonGroup: {
      styleOverrides: {
        root: { gap: 8 },
        grouped: {
          border: `1.5px solid ${palette.lineStrong}`,
          borderRadius: `${radius.chip}px !important`,
        },
      },
    },

    MuiToggleButton: {
      styleOverrides: {
        root: {
          minHeight: 52,
          textTransform: 'none',
          fontSize: 16,
          fontWeight: 600,
          letterSpacing: '-0.01em',
          color: palette.ink,
          backgroundColor: palette.surface,
          transition: 'all .18s ease',
          // Isti nagoveštaj kao na poljima i karticama — okvir, ne siva podloga.
          '&:hover': { backgroundColor: palette.surface, borderColor: tint.line },
          '&.Mui-selected': {
            color: palette.accent,
            backgroundColor: tint.bg,
            borderColor: palette.accent,
            '&:hover': { backgroundColor: tint.bg, borderColor: palette.accent },
          },
        },
      },
    },

    MuiCheckbox: {
      defaultProps: { disableRipple: true },
      styleOverrides: { root: { padding: 0 } },
    },

    MuiRadio: {
      defaultProps: { disableRipple: true },
      styleOverrides: { root: { padding: 0 } },
    },

    MuiLink: {
      defaultProps: { underline: 'none' },
      styleOverrides: {
        root: {
          fontWeight: 600,
          '&:hover': { color: `color-mix(in oklab, ${palette.accent} 80%, ${palette.ink})` },
        },
      },
    },

    MuiDivider: {
      styleOverrides: { root: { borderColor: palette.lineSoft } },
    },

    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: radius.field, fontSize: 13, letterSpacing: '-0.01em' },
      },
    },

    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 24, backgroundColor: palette.bg },
      },
    },

    MuiDrawer: {
      styleOverrides: {
        // U v9 `anchorBottom` stoji na root-u (Modal), ne na paper-u,
        // pa se do papira mora doći ugnežđenim selektorom.
        root: {
          [`&.${drawerClasses.anchorBottom} .${drawerClasses.paper}`]: {
            borderRadius: `${radius.sheet}px ${radius.sheet}px 0 0`,
            backgroundColor: palette.bg,
          },
        },
      },
    },

    MuiBackdrop: {
      styleOverrides: {
        root: {
          backgroundColor: alpha('#101012', 0.45),
          backdropFilter: 'blur(3px)',
          /*
            Zamućenje je za dijaloge i donji list. Padajuća lista (`Menu`) koristi
            nevidljivu pozadinu samo da uhvati klik van liste — bez ovoga je
            običan izbor svrhe putovanja zamućivao celu stranu.
          */
          '&.MuiBackdrop-invisible': { backgroundColor: 'transparent', backdropFilter: 'none' },
        },
      },
    },

    MuiTooltip: {
      styleOverrides: {
        tooltip: { fontSize: 12, borderRadius: 8, backgroundColor: palette.ink },
      },
    },
  },
})

export type AppTheme = typeof theme
