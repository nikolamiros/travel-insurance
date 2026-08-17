import { useLayoutEffect, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { formatPhone, nationalPhone } from '@/domain/validation'
import { messages } from '@/shared/i18n/messages'
import serbiaFlag from '@/assets/flags/rsd.png'

const t = messages.details

/**
 * Broj telefona sa nepromenljivim pozivnim brojem — mobilni ili fiksni.
 *
 * Pozivni broj **nije vrednost polja**: dok je bio, mogao se obrisati ili
 * otkucati drugi put, a polje nikad nije izgledalo prazno pa je oznaka stajala
 * podignuta i kad je broj još nije bio unet — jedino takvo polje u obrascu.
 *
 * Zato se `+381` pojavljuje pod istim uslovom pod kojim se oznaka penje: na
 * fokus ili kad broj postoji. U mirovanju polje izgleda kao svako drugo, a čim
 * se dodirne dobija i pozivni broj i primer zapisa.
 *
 * U stanju stoje same cifre; razmaci su prikaz i prave se pri iscrtavanju.
 */
export function PhoneField({
  id,
  value,
  onChange,
  error,
  helperText,
  field: fieldName,
}: {
  id: string
  /** Nacionalni broj, same cifre. */
  value: string
  onChange: (digits: string) => void
  error?: boolean
  helperText?: string
  /** Oznaka za odvođenje do greške (`useFocusOnReject`). */
  field?: string
}) {
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  /** Gde kursor treba da stoji pošto formatiranje pomeri razmake. */
  const caret = useRef<number | null>(null)

  /*
    `useLayoutEffect`, ne `useEffect`: kursor se premešta pre iscrtavanja, pa
    korisnik ne vidi kako skoči na kraj i vrati se.
  */
  useLayoutEffect(() => {
    if (caret.current === null) return
    inputRef.current?.setSelectionRange(caret.current, caret.current)
    caret.current = null
  })

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const typed = input.value
    let digitsBefore = countDigits(typed.slice(0, input.selectionStart ?? typed.length))
    let digits = nationalPhone(typed)

    /*
      Brisanje razmaka inače ne bi uradilo ništa: razmak nije podatak, pa bi ga
      formatiranje odmah vratilo i korisnik bi pritiskao „backspace" u prazno.
      Tumači se kao namera da se obriše cifra ispred razmaka.
    */
    const deletedSeparator =
      (event.nativeEvent as InputEvent).inputType === 'deleteContentBackward' &&
      digits.length === value.length &&
      digitsBefore > 0
    if (deletedSeparator) {
      digits = digits.slice(0, digitsBefore - 1) + digits.slice(digitsBefore)
      digitsBefore -= 1
    }

    caret.current = caretAfterDigits(formatPhone(digits), digitsBefore)
    onChange(digits)
  }

  return (
    <TextField
      id={id}
      label={t.phone}
      placeholder={t.phonePlaceholder}
      type="tel"
      // `tel-national`, ne `tel`: pozivni broj daje polje, ne korisnik.
      autoComplete="tel-national"
      value={formatPhone(value)}
      onChange={handleChange}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      error={error}
      {...(fieldName ? { 'data-field': fieldName } : {})}
      {...(helperText ? { helperText } : {})}
      slotProps={{
        input: focused || value ? { startAdornment: <DialCode /> } : {},
        htmlInput: {
          ref: inputRef,
          inputMode: 'tel',
          /*
            Ime polja ne sme da se menja na fokus, pa pozivni broj stoji u njemu
            i dok se ukras ne vidi. Vidljiva oznaka je sadržana u imenu, kako
            WCAG 2.5.3 traži.
          */
          'aria-label': `${t.phone} (${t.phoneDialCode})`,
          /*
            Bez `maxLength`: nalepljen „+381 64 123 4567" ima 16 znakova i bio bi
            odsečen pre nego što `nationalPhone` stigne da skine pozivni broj.
            Dužinu ograničava normalizacija, ne polje.
          */
        },
      }}
    />
  )
}

/**
 * Zastava i pozivni broj, odvojeni od unosa pregradom.
 *
 * Bez padajuće liste država namerno: polisa se izdaje uz JMBG i adresu iz
 * domaćeg PTT šifarnika, pa je strani broj rub slučaja koji ne opravdava
 * kontrolu koja se nikad ne otvara.
 */
function DialCode() {
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        gap: 0.875,
        flex: 'none',
        pr: 1.25,
        mr: 1.25,
        borderRight: '1px solid',
        borderColor: 'line.strong',
      }}
    >
      <Box
        component="img"
        src={serbiaFlag}
        // Ukras: značenje nosi „+381" pored, pa bi opis zastave bio drugo ime za isto.
        alt=""
        sx={{
          width: 24,
          height: 24,
          borderRadius: '999px',
          display: 'block',
          flex: 'none',
          objectFit: 'cover',
          // Donja traka zastave je bela i bez obruča se stapa sa podlogom polja.
          border: '1px solid',
          borderColor: 'rgba(22,22,26,.16)',
        }}
      />
      <Typography sx={{ fontSize: 16, color: 'ink.3', fontVariantNumeric: 'tabular-nums' }}>
        {t.phoneDialCode}
      </Typography>
    </Stack>
  )
}

function countDigits(value: string): number {
  return value.replace(/\D/g, '').length
}

/** Mesto iza `count`-te cifre — kursor prati cifre, a ne znakove sa razmacima. */
function caretAfterDigits(formatted: string, count: number): number {
  if (count <= 0) return 0
  let seen = 0
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i] ?? '')) {
      seen += 1
      if (seen === count) return i + 1
    }
  }
  return formatted.length
}
