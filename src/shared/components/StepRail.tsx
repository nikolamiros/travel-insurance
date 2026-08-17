import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { Check } from 'lucide-react'

/**
 * Traka koraka: krug po fazi, spojen linijom napretka.
 *
 * Ranije su ovde stajali samo obojeni pravougaonici (`PhaseProgress`). Oni
 * kažu *koliko* je urađeno, ali ne i *šta* — na telefonu se nije videlo da
 * postoje četiri koraka niti kako se zovu. Krugovi nose broj koraka, a čim je
 * korak gotov broj ustupa mesto kvačici: gotovo i tekuće se tada razlikuju i po
 * obliku, ne samo po boji (WCAG 1.4.1).
 *
 * Popunjenost stiže kao podatak, a ne računa se ovde: `shared/` ne sme da zna
 * za `features/`. Ranije je komponenta uvozila `phaseProgress` iz čarobnjaka,
 * pa je deljeni sloj zavisio od jedne konkretne funkcionalnosti.
 */
export function StepRail({
  values,
  phaseNames,
  labels,
  currentIndex,
  statusText,
  size = 'sm',
}: {
  /** Popunjenost svake faze, 0–100. */
  values: readonly number[]
  /** Puna imena — idu čitaču ekrana, bez obzira na to šta se vidi. */
  phaseNames: readonly string[]
  /** Natpisi ispod krugova; na uskom ekranu skraćeni. */
  labels: readonly string[]
  currentIndex: number
  statusText: { done: string; current: string; upcoming: string }
  size?: 'sm' | 'md'
}) {
  const node = size === 'sm' ? 22 : 26
  const last = values.length - 1
  // `minmax(0, 1fr)`, ne `1fr`: podrazumevani minimum kolone je širina sadržaja,
  // pa bi duži natpis razvukao svoju kolonu i pomerio krugove iz ravnomernog
  // rasporeda umesto da se skrati.

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}>
      {values.map((value, i) => {
        const done = currentIndex > i
        const active = currentIndex === i
        const name = phaseNames[i] ?? `Faza ${i + 1}`

        return (
          <Box
            key={name}
            role="progressbar"
            aria-label={`${name} — ${done ? statusText.done : active ? statusText.current : statusText.upcoming}`}
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={100}
            sx={{ position: 'relative', display: 'grid', justifyItems: 'center', gap: 0.75 }}
          >
            {/*
              Veza ka sledećem krugu ide od sredine ove kolone do sredine
              naredne, pa je široka tačno jednu kolonu. Krug je iznad nje i
              neproziran, tako da linija „ulazi" pod njega bez rupe.
            */}
            {i < last && (
              <Box
                aria-hidden
                sx={{
                  position: 'absolute',
                  left: '50%',
                  width: '100%',
                  top: node / 2 - 1.5,
                  height: 3,
                  borderRadius: '999px',
                  bgcolor: 'line.strong',
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={(theme) => ({
                    height: '100%',
                    width: `${value}%`,
                    borderRadius: '999px',
                    bgcolor: 'primary.main',
                    transition: `width .5s ${theme.easing.standard}`,
                  })}
                />
              </Box>
            )}

            <Box
              aria-hidden
              sx={(theme) => ({
                position: 'relative',
                width: node,
                height: node,
                borderRadius: '999px',
                display: 'grid',
                placeItems: 'center',
                fontSize: size === 'sm' ? 11 : 12,
                fontWeight: 700,
                bgcolor: done || active ? 'primary.main' : 'line.strong',
                color: done || active ? 'primary.contrastText' : 'ink.4',
                // Prsten odvaja tekući krug od već završenih, koji dele istu boju.
                boxShadow: active ? '0 0 0 3px var(--mui-palette-tint-bg)' : 'none',
                transition: `background-color .3s ${theme.easing.standard}, box-shadow .3s ${theme.easing.standard}`,
              })}
            >
              {done ? <Check size={size === 'sm' ? 13 : 15} strokeWidth={3} /> : i + 1}
            </Box>

            <Typography
              aria-hidden
              variant={size === 'sm' ? 'caption' : 'body2'}
              sx={{
                maxWidth: '100%',
                fontSize: size === 'sm' ? 10.5 : undefined,
                lineHeight: 1.2,
                fontWeight: active ? 700 : 600,
                textAlign: 'center',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: active ? 'text.primary' : done ? 'text.secondary' : 'ink.5',
              }}
            >
              {labels[i] ?? name}
            </Typography>
          </Box>
        )
      })}
    </Box>
  )
}
