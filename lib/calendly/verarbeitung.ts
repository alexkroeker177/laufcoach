import type { CalendlyEreignis } from "./payload"

export type TerminStatus = "aktiv" | "abgesagt" | "umgebucht"

export type TerminDaten = {
  inviteeUri: string
  eventUri: string
  eventTypUri: string | null
  eventName: string
  start: string
  ende: string
  name: string
  email: string
  antwort: string | null
  utm: CalendlyEreignis["utm"]
  status: TerminStatus
  abgesagtVon: string | null
  absagegrund: string | null
  alterInviteeUri: string | null
  neuerInviteeUri: string | null
  calendlyErstelltAm: string | null
}

export type Speichern = (termin: TerminDaten) => Promise<TerminStatus>

function basis(e: CalendlyEreignis, status: TerminStatus): TerminDaten {
  return {
    inviteeUri: e.inviteeUri,
    eventUri: e.event.uri,
    eventTypUri: e.event.typUri,
    eventName: e.event.name,
    start: e.event.start,
    ende: e.event.ende,
    name: e.name,
    email: e.email,
    antwort: e.antwort,
    utm: e.utm,
    status,
    abgesagtVon: null,
    absagegrund: null,
    alterInviteeUri: e.alterInviteeUri,
    neuerInviteeUri: e.neuerInviteeUri,
    calendlyErstelltAm: e.erstelltAm,
  }
}

export function gebucht(e: CalendlyEreignis): TerminDaten {
  return basis(e, "aktiv")
}

export function abgesagt(e: CalendlyEreignis): TerminDaten {
  return {
    ...basis(e, "abgesagt"),
    abgesagtVon: e.absage?.von ?? null,
    absagegrund: e.absage?.grund ?? null,
  }
}

export function umgebucht(e: CalendlyEreignis): TerminDaten {
  return basis(e, "umgebucht")
}

export function zuTermin(e: CalendlyEreignis): TerminDaten {
  if (e.art === "invitee.created") return gebucht(e)
  return e.umgebucht ? umgebucht(e) : abgesagt(e)
}

export async function verarbeite(e: CalendlyEreignis, speichern: Speichern): Promise<TerminStatus> {
  return speichern(zuTermin(e))
}
