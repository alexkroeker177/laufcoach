export type CalendlyEreignis = {
  art: "invitee.created" | "invitee.canceled"
  erstelltAm: string | null
  inviteeUri: string
  email: string
  name: string
  umgebucht: boolean
  event: {
    uri: string
    typUri: string | null
    name: string
    start: string
    ende: string
  }
  utm: { source: string | null; campaign: string | null; content: string | null }
  antwort: string | null
  absage: { von: string | null; grund: string | null } | null
  alterInviteeUri: string | null
  neuerInviteeUri: string | null
}

export type LeseErgebnis =
  | { ok: true; ereignis: CalendlyEreignis }
  | { ok: false; grund: "kein-json" | "unbekanntes-ereignis" | "felder-fehlen" }

const FRAGE_ZIEL = "Was möchtest du im Gespräch klären?"

function obj(wert: unknown): Record<string, unknown> | null {
  return wert !== null && typeof wert === "object" && !Array.isArray(wert)
    ? (wert as Record<string, unknown>)
    : null
}

function text(wert: unknown, max: number): string | null {
  if (typeof wert !== "string") return null
  const sauber = wert.trim()
  return sauber ? sauber.slice(0, max) : null
}

function zeit(wert: unknown): string | null {
  if (typeof wert !== "string" || Number.isNaN(Date.parse(wert))) return null
  return wert
}

function leseAntwort(liste: unknown): string | null {
  if (!Array.isArray(liste)) return null
  const paare = liste
    .map(obj)
    .filter((p): p is Record<string, unknown> => p !== null)
    .map((p) => ({ frage: text(p.question, 300), antwort: text(p.answer, 2000) }))
    .filter((p) => p.antwort)

  const ziel = paare.find((p) => p.frage === FRAGE_ZIEL)
  if (ziel) return ziel.antwort
  if (paare.length === 0) return null
  if (paare.length === 1) return paare[0].antwort
  return paare.map((p) => `${p.frage ?? "Frage"}: ${p.antwort}`).join("\n").slice(0, 4000)
}

export function leseEreignis(rohText: string): LeseErgebnis {
  let daten: unknown
  try {
    daten = JSON.parse(rohText)
  } catch {
    return { ok: false, grund: "kein-json" }
  }

  const wurzel = obj(daten)
  const art = wurzel?.event
  if (art !== "invitee.created" && art !== "invitee.canceled") {
    return { ok: false, grund: "unbekanntes-ereignis" }
  }

  const p = obj(wurzel?.payload)
  const se = obj(p?.scheduled_event)
  const tracking = obj(p?.tracking)
  const absage = obj(p?.cancellation)

  const inviteeUri = text(p?.uri, 500)
  const email = text(p?.email, 254)?.toLowerCase() ?? null
  const name = text(p?.name, 200)
  const eventUri = text(se?.uri, 500)
  const eventName = text(se?.name, 200)
  const start = zeit(se?.start_time)
  const ende = zeit(se?.end_time)

  if (!inviteeUri || !email || !name || !eventUri || !eventName || !start || !ende) {
    return { ok: false, grund: "felder-fehlen" }
  }

  return {
    ok: true,
    ereignis: {
      art,
      erstelltAm: zeit(wurzel?.created_at),
      inviteeUri,
      email,
      name,
      umgebucht: p?.rescheduled === true,
      event: {
        uri: eventUri,
        typUri: text(se?.event_type, 500),
        name: eventName,
        start,
        ende,
      },
      utm: {
        source: text(tracking?.utm_source, 200),
        campaign: text(tracking?.utm_campaign, 200),
        content: text(tracking?.utm_content, 200),
      },
      antwort: leseAntwort(p?.questions_and_answers),
      absage: absage
        ? { von: text(absage.canceled_by, 200), grund: text(absage.reason, 1000) }
        : null,
      alterInviteeUri: text(p?.old_invitee, 500),
      neuerInviteeUri: text(p?.new_invitee, 500),
    },
  }
}
