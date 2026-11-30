import { laufstand, typen, zeitProWoche, ziele, type Choice, type Laeufertyp } from "@/lib/quiz"

const euroFormat = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" })
const euroGanz = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
})
const datumFormat = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})
const datumZeitFormat = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

export function euro(betrag: number, ganz = false) {
  return (ganz ? euroGanz : euroFormat).format(betrag)
}

export function datum(iso: string) {
  return datumFormat.format(new Date(iso))
}

export function datumZeit(iso: string) {
  return datumZeitFormat.format(new Date(iso))
}

function label(wert: string, choices: Choice[]) {
  return choices.find((c) => c.value === wert)?.label ?? wert
}

export const zielLabel = (wert: string) => label(wert, ziele)
export const laufstandLabel = (wert: string) => label(wert, laufstand)
export const zeitLabel = (wert: string) => label(wert, zeitProWoche)
export const typLabel = (wert: string) => typen[wert as Laeufertyp]?.name ?? wert
