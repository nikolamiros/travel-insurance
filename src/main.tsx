import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
/**
 * Namerno `wght` varijanta (podrazumevana), ne `opsz`.
 *
 * Optička osa zbija krupan tekst — naslov od 34px ispada ~6% uži. Prototip
 * učitava statički Inter sa Google Fonts, koji tu osu nema, pa bi `opsz`
 * značio vidljivo drugačije naslove nego u HTML verziji.
 */
import '@fontsource-variable/inter'
import { App } from './App'

const container = document.getElementById('root')
if (!container) throw new Error('Nedostaje #root element.')

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
