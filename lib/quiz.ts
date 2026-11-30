export type Choice = { value: string; label: string }

export const ziele: Choice[] = [
  { value: "fit", label: "Fit werden" },
  { value: "5km", label: "Erste 5 km" },
  { value: "10km", label: "10 km unter einer Stunde" },
  { value: "halbmarathon", label: "Halbmarathon" },
]

export const laufstand: Choice[] = [
  { value: "anfang", label: "Ich fange gerade an" },
  { value: "ab-und-zu", label: "Ich laufe ab und zu" },
  { value: "regelmaessig", label: "Ich laufe regelmäßig" },
]

export const zeitProWoche: Choice[] = [
  { value: "1-2", label: "1 bis 2 Stunden" },
  { value: "2-4", label: "2 bis 4 Stunden" },
  { value: "4+", label: "Mehr als 4 Stunden" },
]

export type QuizAntworten = {
  ziel: string
  laufstand: string
  zeit: string
  verletzungen: string
  vorname: string
  email: string
  newsletter: boolean
}

export type Laeufertyp =
  | "wiedereinsteiger"
  | "ziellaeufer"
  | "genusslaeufer"
  | "ambitioniert"

export const typen: Record<
  Laeufertyp,
  { name: string; auswertung: (vorname: string) => string }
> = {
  wiedereinsteiger: {
    name: "Wiedereinsteiger",
    auswertung: (vorname) =>
      `${vorname}, du willst wieder reinkommen, ohne dich zu verletzen. Genau dafür bauen wir deinen Plan langsam auf: kurze Einheiten, viel Gehen und Laufen im Wechsel und genug Pausen, damit dein Körper mitkommt.`,
  },
  ziellaeufer: {
    name: "Zielläufer",
    auswertung: (vorname) =>
      `${vorname}, du hast ein klares Ziel vor Augen und willst einen Plan, der dich sicher dorthin bringt. Wir rechnen von deinem Zieltag rückwärts und legen fest, was du jede Woche läufst.`,
  },
  genusslaeufer: {
    name: "Genussläufer",
    auswertung: (vorname) =>
      `${vorname}, du läufst für den Kopf und willst dranbleiben, statt schneller zu werden. Wir finden einen Rhythmus, der in deine Woche passt und dir Lust aufs nächste Mal macht.`,
  },
  ambitioniert: {
    name: "Ambitionierte",
    auswertung: (vorname) =>
      `${vorname}, du läufst schon regelmäßig und willst mehr: einen Halbmarathon oder eine neue Bestzeit. Wir bringen Struktur in dein Training, mit Tempo, langen Läufen und gezielter Erholung.`,
  },
}

export function bestimmeTyp(a: QuizAntworten): Laeufertyp {
  if (a.ziel === "halbmarathon") return "ambitioniert"
  if (a.laufstand === "regelmaessig" && a.zeit === "4+") return "ambitioniert"
  if (a.ziel === "5km" || a.ziel === "10km") return "ziellaeufer"
  if (a.laufstand === "anfang" || a.verletzungen.trim().length > 0) {
    return "wiedereinsteiger"
  }
  return "genusslaeufer"
}

export const CALENDLY_URL =
  process.env.NEXT_PUBLIC_CALENDLY_URL ??
  "https://calendly.com/cherryblossomautomations/erstgesprach-mit-mara-30-min"
