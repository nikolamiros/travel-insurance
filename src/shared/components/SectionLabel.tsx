import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { SxProps, Theme } from '@mui/material/styles'

/** „Početak osiguranja" — oznaka iznad grupe kontrola (ne iznad polja za unos). */
export function SectionLabel({
  children,
  component = 'span',
  id,
  htmlFor,
  sx,
}: {
  children: ReactNode
  component?: React.ElementType
  id?: string
  htmlFor?: string
  sx?: SxProps<Theme>
}) {
  return (
    <Typography
      variant="sectionLabel"
      component={component}
      {...(id ? { id } : {})}
      {...(htmlFor ? { htmlFor } : {})}
      // ink.3, ne ink.4: na 13px svetlija siva ne dostiže kontrast 4.5:1 (WCAG 1.4.3).
      sx={[{ color: 'ink.3', display: 'block' }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {children}
    </Typography>
  )
}
