import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'

export interface DropdownOption<T extends string> {
  readonly value: T
  readonly label: string
}

export interface DropdownProps<T extends string> {
  /** Oznaka koju komponenta sama iscrtava. Izostavi je uz `labelledBy`. */
  label?: string
  /** `id` već vidljive oznake — kada naslov sekcije služi i kao oznaka polja. */
  labelledBy?: string
  /**
   * Prazan niz znači „nije izabrano" — polje tada prikazuje samo oznaku, kao da
   * je prazno. `null` se ne prima jer bi ga MUI shvatio kao nekontrolisano polje.
   */
  value: T | ''
  options: readonly DropdownOption<T>[]
  onChange: (value: T) => void
  /** Poruka ispod polja; prosledi razmak da visina ne poskakuje. */
  helperText?: string
  error?: boolean
  /**
   * Polje ostaje na ekranu, ali se ne može menjati — za kaskadne liste, gde
   * skrivanje polja pomera ceo raspored svaki put kad se izbor promeni.
   */
  disabled?: boolean
  /**
   * Oznaka za odvođenje do greške (`useFocusOnReject`). Stoji na korenu polja,
   * a ne na `input`-u: MUI za padajuću listu renderuje **skriveni** `input`, pa
   * bi `id` završio na elementu koji se ne sme fokusirati.
   */
  field?: string
}

/**
 * Padajuća lista sa lebdećom oznakom.
 *
 * Postoji da bi svaki izbor iz liste izgledao i ponašao se isto — oznaka stoji
 * u polju i penje se na okvir kad je nešto izabrano, veza `aria-labelledby` se
 * pravi sama, a stil polja stiže iz teme. Kada zatreba izmena (drugačija
 * strelica, gušće stavke), menja se ovde, a ne na svakom mestu upotrebe.
 */
export function Dropdown<T extends string>({
  label,
  labelledBy,
  value,
  options,
  onChange,
  helperText,
  error,
  disabled,
  field,
}: DropdownProps<T>) {
  return (
    <TextField
      select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      error={error}
      helperText={helperText}
      disabled={disabled}
      {...(field ? { 'data-field': field } : {})}
      {...(label !== undefined ? { label } : {})}
      /*
        `labelId`, a ne `aria-labelledby` na `htmlInput`: MUI za padajuću listu
        renderuje `div[role=combobox]` i sam mu postavlja oznaku iz ovog propa —
        skriveni `input` čitač ekrana ne vidi. Postavlja se samo kad oznaku daje
        naslov sekcije; uz sopstvenu oznaku vezu pravi `TextField`.
      */
      {...(labelledBy ? { slotProps: { select: { labelId: labelledBy } } } : {})}
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  )
}
