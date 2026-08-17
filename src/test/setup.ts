import '@testing-library/jest-dom/vitest'

// jsdom nema implementaciju skrolovanja; aplikacija ga zove pri promeni koraka.
window.scrollTo = () => {}

// MUI `useMediaQuery` traži matchMedia — u testovima se ponaša kao uzak ekran.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}
