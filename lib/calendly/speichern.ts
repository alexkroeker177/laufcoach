import "server-only"

import { supabaseAdmin } from "@/lib/supabase"

import type { Speichern, TerminStatus } from "./verarbeitung"

export const speichereTermin: Speichern = async (t) => {
  const { data, error } = await supabaseAdmin().rpc("calendly_termin_speichern", {
    p_invitee_uri: t.inviteeUri,
    p_event_uri: t.eventUri,
    p_event_typ_uri: t.eventTypUri,
    p_event_name: t.eventName,
    p_start_zeit: t.start,
    p_end_zeit: t.ende,
    p_name: t.name,
    p_email: t.email,
    p_antwort: t.antwort,
    p_utm_source: t.utm.source,
    p_utm_campaign: t.utm.campaign,
    p_utm_content: t.utm.content,
    p_status: t.status,
    p_abgesagt_von: t.abgesagtVon,
    p_absagegrund: t.absagegrund,
    p_alter_invitee_uri: t.alterInviteeUri,
    p_neuer_invitee_uri: t.neuerInviteeUri,
    p_calendly_erstellt_am: t.calendlyErstelltAm,
  })
  if (error) throw new Error(`Termin konnte nicht gespeichert werden: ${error.message}`)
  return data as TerminStatus
}
