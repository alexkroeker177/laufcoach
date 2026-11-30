import { leseEreignis } from "@/lib/calendly/payload"
import { pruefeSignatur } from "@/lib/calendly/signatur"
import { speichereTermin } from "@/lib/calendly/speichern"
import { verarbeite } from "@/lib/calendly/verarbeitung"

const MAX_BYTES = 64 * 1024
const STANDARD_TOLERANZ_SEK = 180

function toleranzSek(): number {
  const wert = process.env.CALENDLY_SIGNATUR_TOLERANZ_SEK
  if (wert === undefined || process.env.NODE_ENV === "production") return STANDARD_TOLERANZ_SEK
  const zahl = Number(wert)
  return Number.isInteger(zahl) && zahl >= 0 ? zahl : STANDARD_TOLERANZ_SEK
}

function antwort(status: number, text: string) {
  return Response.json({ ergebnis: text }, { status })
}

export async function POST(request: Request) {
  const schluessel = process.env.CALENDLY_WEBHOOK_SIGNING_KEY
  if (!schluessel) {
    console.error("Calendly-Webhook: CALENDLY_WEBHOOK_SIGNING_KEY fehlt")
    return antwort(500, "nicht eingerichtet")
  }

  const laenge = Number(request.headers.get("content-length") ?? 0)
  if (laenge > MAX_BYTES) return antwort(413, "zu groß")

  const rohBody = new Uint8Array(await request.arrayBuffer())
  if (rohBody.byteLength > MAX_BYTES) return antwort(413, "zu groß")

  const signatur = pruefeSignatur(
    rohBody,
    request.headers.get("calendly-webhook-signature"),
    schluessel,
    { jetztSek: Math.floor(Date.now() / 1000), toleranzSek: toleranzSek() },
  )
  if (!signatur.ok) {
    console.warn(`Calendly-Webhook abgelehnt: ${signatur.grund}`)
    return antwort(401, "signatur ungültig")
  }

  const gelesen = leseEreignis(new TextDecoder().decode(rohBody))
  if (!gelesen.ok) {
    if (gelesen.grund === "unbekanntes-ereignis") return antwort(200, "ignoriert")
    console.warn(`Calendly-Webhook unlesbar: ${gelesen.grund}`)
    return antwort(400, "payload ungültig")
  }

  try {
    const status = await verarbeite(gelesen.ereignis, speichereTermin)
    return antwort(200, status)
  } catch (fehler) {
    console.error("Calendly-Webhook:", fehler instanceof Error ? fehler.message : fehler)
    return antwort(500, "speichern fehlgeschlagen")
  }
}
