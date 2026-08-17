/**
 * Poravnavanje teksta za pretragu — skida dijakritike i razliku malih i velikih
 * slova, pa „nemacka" pogađa „Nemačka", a „bulevar oslobodjenja" pogađa
 * „Bulevar oslobođenja".
 *
 * `đ` se rešava posebno: ono nije slovo sa znakom iznad, nego zasebno slovo, pa
 * ga `NFD` rastavljanje ne dira.
 */
export function fold(value: string): string {
  return (
    value
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/đ/gi, 'd')
      .toLowerCase()
      /*
        Bez tastature sa našim slovima `đ` se najčešće kuca kao „dj" — pa
        „oslobodjenja" mora da pogodi „oslobođenja". Sažimanje širi pogotke i
        kada je „dj" stvarno dva slova („odjek" → „odek"), što je za pretragu
        prihvatljivo.
      */
      .replace(/dj/g, 'd')
  )
}
