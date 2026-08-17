import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import Box from '@mui/material/Box'
import { visuallyHidden } from '@mui/utils'
import type { ReactNode } from 'react'

/**
 * Kartica koja se ponaša kao radio dugme.
 *
 * Prototip je ovo crtao kao `<button>` sa nacrtanim kružićem — izgledalo je
 * kao izbor, ali čitač ekrana nije znao da su opcije povezane, a strelice na
 * tastaturi nisu radile. Ovde nosivi element ostaje pravi `<input type=radio>`
 * unutar `RadioGroup`, pa se ponašanje dobija besplatno; menja se samo izgled.
 */

interface RadioCardProps {
  value: string
  selected: boolean
  children: ReactNode
  /**
   * Kružić sa desne strane (zone), leve (planovi) ili nigde — kod nekih
   * kartica prototip stanje pokazuje samo bojom, bez kružića.
   */
  dotPlacement?: 'start' | 'end' | 'none'
  /** Kartica sa sopstvenim okvirom i senkom; isključi kad je ugnežđena. */
  bordered?: boolean
  disabled?: boolean
  /**
   * Kartica stoji na akcentnoj podlozi (istaknuti paket). Kružić tada radi
   * belom bojom — akcenat na akcentu se ne vidi.
   */
  onColor?: boolean
}

function Dot({ selected, onColor }: { selected: boolean; onColor: boolean }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: 22,
        height: 22,
        borderRadius: '999px',
        flex: 'none',
        display: 'grid',
        placeItems: 'center',
        border: '1.5px solid',
        transition: 'all .2s ease',
        borderColor: onColor
          ? selected
            ? '#FFFFFF'
            : 'rgba(255,255,255,.6)'
          : selected
            ? 'primary.main'
            : 'line.strong',
        bgcolor: onColor
          ? selected
            ? '#FFFFFF'
            : 'transparent'
          : selected
            ? 'primary.main'
            : 'background.paper',
      }}
    >
      <Box
        sx={{
          width: 7,
          height: 7,
          borderRadius: '999px',
          bgcolor: selected ? (onColor ? 'primary.main' : 'primary.contrastText') : 'transparent',
        }}
      />
    </Box>
  )
}

export function RadioCard({
  value,
  selected,
  children,
  dotPlacement = 'end',
  bordered = true,
  disabled = false,
  onColor = false,
}: RadioCardProps) {
  const hidden = dotPlacement === 'none'

  return (
    <FormControlLabel
      value={value}
      disabled={disabled}
      labelPlacement={dotPlacement === 'end' ? 'start' : 'end'}
      control={
        <Radio
          disableRipple
          icon={<Dot selected={false} onColor={onColor} />}
          checkedIcon={<Dot selected onColor={onColor} />}
          // Kada kružić nije deo dizajna, input i dalje mora da postoji i da
          // prima fokus — samo se sklanja sa ekrana.
          sx={
            hidden
              ? visuallyHidden
              : {
                  alignSelf: dotPlacement === 'start' ? 'flex-start' : 'center',
                  mt: dotPlacement === 'start' ? 0.4 : 0,
                }
          }
        />
      }
      label={<Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>}
      sx={(theme) => ({
        m: 0,
        width: '100%',
        gap: hidden ? 0 : 1.75,
        alignItems: dotPlacement === 'start' ? 'flex-start' : 'center',
        p: bordered ? 2.25 : 0,
        borderRadius: bordered ? `${theme.radius.card}px` : 0,
        ...(bordered && {
          border: '1.5px solid',
          borderColor: selected ? 'primary.main' : 'line.strong',
          bgcolor: 'background.paper',
          boxShadow: selected ? theme.layer.selected : theme.layer.card,
        }),
        transition: 'all .2s ease',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        // Label mora da se rastegne — podrazumevano se skuplja na sadržaj.
        '& .MuiFormControlLabel-label': { flex: 1, minWidth: 0 },
        ...(bordered && { '&:hover': { borderColor: selected ? 'primary.main' : 'tint.line' } }),
      })}
    />
  )
}

/**
 * Kartica bez kružića, kod koje izbor nosi tint pozadina i okvir —
 * „Broj putovanja" i „Način plaćanja" iz prototipa.
 */
export function RadioTile({
  value,
  selected,
  children,
  disabled = false,
}: Omit<RadioCardProps, 'dotPlacement' | 'bordered'>) {
  return (
    <FormControlLabel
      value={value}
      disabled={disabled}
      control={<Radio disableRipple sx={visuallyHidden} />}
      label={<Box sx={{ minWidth: 0 }}>{children}</Box>}
      sx={(theme) => ({
        m: 0,
        width: '100%',
        height: '100%',
        alignItems: 'flex-start',
        p: 1.875,
        borderRadius: `${theme.radius.field}px`,
        border: '1.5px solid',
        borderColor: selected ? 'primary.main' : 'line.strong',
        bgcolor: selected ? 'tint.bg' : 'background.paper',
        transition: 'all .18s ease',
        cursor: disabled ? 'default' : 'pointer',
        '& .MuiFormControlLabel-label': { flex: 1, minWidth: 0 },
        '&:hover': { borderColor: selected ? 'primary.main' : 'tint.line' },
      })}
    />
  )
}
