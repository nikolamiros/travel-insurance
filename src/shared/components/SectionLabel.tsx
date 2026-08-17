import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { SxProps, Theme } from '@mui/material/styles'

/** „PRVI DAN PUTOVANJA" — sitna verzalna oznaka iznad grupe kontrola. */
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
      sx={[{ color: 'ink.4', display: 'block' }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {children}
    </Typography>
  )
}
