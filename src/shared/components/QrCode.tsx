import Box from '@mui/material/Box'

/**
 * Dekorativna QR mreža — nije čitljiv kod.
 *
 * Prototip je isto crtao pseudo-nasumične ćelije. Za produkciju je potreban
 * NBS IPS QR zapis (definisan format polja), pa ovo ostaje samo kao vizuelni
 * čuvar mesta i zato je označeno `aria-hidden`.
 */

const GRID = 11

function cells(seed: number): boolean[] {
  const out: boolean[] = []
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      const isCorner =
        (row < 3 && col < 3) || (row < 3 && col > GRID - 4) || (row > GRID - 4 && col < 3)
      if (isCorner) {
        const r = row > GRID - 4 ? row - (GRID - 3) : row
        const c = col > GRID - 4 ? col - (GRID - 3) : col
        out.push(r === 1 && c === 1 ? true : r === 0 || r === 2 || c === 0 || c === 2)
      } else {
        out.push(((row * 7 + col * 13 + ((row * col) % 5)) * seed) % 11 > 5)
      }
    }
  }
  return out
}

export function QrCode({ seed, size = 86 }: { seed: number; size?: number }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        flex: 'none',
        borderRadius: 1.5,
        bgcolor: '#FFFFFF',
        p: 0.875,
        display: 'grid',
        gridTemplateColumns: `repeat(${GRID}, 1fr)`,
        gap: '1px',
      }}
    >
      {cells(seed).map((on, i) => (
        <Box
          key={i}
          sx={{
            width: '100%',
            aspectRatio: '1',
            borderRadius: '1px',
            bgcolor: on ? '#16161A' : 'transparent',
          }}
        />
      ))}
    </Box>
  )
}
