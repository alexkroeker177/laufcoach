import "server-only"

import { aktuellesMitglied, nurAdmin, supabaseMitSitzung } from "@/lib/auth"

export type LeadZeile = {
  id: string
  created_at: string
  vorname: string
  nachname: string | null
  email: string
  ziel: string
  laufstand: string
  zeit: string
  verletzungen: string | null
  laeufertyp: string
  newsletter: boolean
  utm_content: string | null
  herkunft: string
}

export type TerminZeile = {
  id: string
  start_zeit: string
  name: string
  email: string
  status: "aktiv" | "abgesagt" | "umgebucht"
  teilnahme: "stattgefunden" | "nicht_erschienen" | null
  quelle: string
  utm_content: string | null
  antwort: string | null
  calendly_erstellt_am: string | null
  leads: { laeufertyp: string } | null
}

export type AnzeigenWerte = {
  anzeigeId: string
  name: string
  format: string
  utmContent: string
  ausgaben: number
  leadsMeta: number
  leadsQuiz: number
  termine: number
  gespraeche: number
  kaeufe: number
  umsatz: number
  bezahlt: number
}

export type Auswertung = {
  zeitraum: string
  anzeigen: AnzeigenWerte[]
  ohneAnzeige: Omit<AnzeigenWerte, "anzeigeId" | "name" | "format" | "utmContent" | "ausgaben" | "leadsMeta">
  leadsProTag: Record<string, string | number>[]
}

export async function ladeLeads(): Promise<LeadZeile[]> {
  await aktuellesMitglied()
  const supabase = await supabaseMitSitzung()
  const { data, error } = await supabase
    .from("leads")
    .select(
      "id, created_at, vorname, nachname, email, ziel, laufstand, zeit, verletzungen, laeufertyp, newsletter, utm_content, herkunft"
    )
    .order("created_at", { ascending: false })
  if (error) throw new Error(`Leads konnten nicht geladen werden: ${error.message}`)
  return data
}

export async function ladeTermine(): Promise<TerminZeile[]> {
  await aktuellesMitglied()
  const supabase = await supabaseMitSitzung()
  const { data, error } = await supabase
    .from("termine")
    .select(
      "id, start_zeit, name, email, status, teilnahme, quelle, utm_content, antwort, calendly_erstellt_am, leads(laeufertyp)"
    )
    .order("start_zeit", { ascending: false })
  if (error) throw new Error(`Termine konnten nicht geladen werden: ${error.message}`)
  return data as unknown as TerminZeile[]
}

function tagInBerlin(iso: string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date(iso))
}

export async function ladeAuswertung(): Promise<Auswertung> {
  await nurAdmin()
  const supabase = await supabaseMitSitzung()
  const [anzeigen, leads, termine, verkaeufe] = await Promise.all([
    supabase.from("anzeigen").select("*").order("anzeige_id"),
    supabase.from("leads").select("id, created_at, utm_content"),
    supabase.from("termine").select("lead_id, teilnahme"),
    supabase.from("verkaeufe").select("lead_id, preis_eur, bezahlt_eur"),
  ])
  for (const r of [anzeigen, leads, termine, verkaeufe]) {
    if (r.error) throw new Error(`Auswertung konnte nicht geladen werden: ${r.error.message}`)
  }

  const anzeigeVonLead = new Map<string, string | null>()
  for (const l of leads.data!) anzeigeVonLead.set(l.id, l.utm_content)

  const leer = () => ({
    leadsQuiz: 0,
    termine: new Set<string>(),
    gespraeche: new Set<string>(),
    kaeufe: 0,
    umsatz: 0,
    bezahlt: 0,
  })
  const werte = new Map<string | null, ReturnType<typeof leer>>()
  const bekannt = new Set(anzeigen.data!.map((a) => a.utm_content as string))
  const schluessel = (utm: string | null | undefined) => (utm && bekannt.has(utm) ? utm : null)
  const holen = (utm: string | null | undefined) => {
    const k = schluessel(utm)
    if (!werte.has(k)) werte.set(k, leer())
    return werte.get(k)!
  }

  for (const l of leads.data!) holen(l.utm_content).leadsQuiz++
  for (const t of termine.data!) {
    if (!t.lead_id) continue
    const w = holen(anzeigeVonLead.get(t.lead_id))
    w.termine.add(t.lead_id)
    if (t.teilnahme === "stattgefunden") w.gespraeche.add(t.lead_id)
  }
  for (const v of verkaeufe.data!) {
    const w = holen(v.lead_id ? anzeigeVonLead.get(v.lead_id) : null)
    w.kaeufe++
    w.umsatz += Number(v.preis_eur)
    w.bezahlt += Number(v.bezahlt_eur)
  }

  const zahlen = (w: ReturnType<typeof leer>) => ({
    leadsQuiz: w.leadsQuiz,
    termine: w.termine.size,
    gespraeche: w.gespraeche.size,
    kaeufe: w.kaeufe,
    umsatz: w.umsatz,
    bezahlt: w.bezahlt,
  })

  const tage = new Map<string, Record<string, string | number>>()
  for (const l of leads.data!) {
    const k = schluessel(l.utm_content)
    if (!k) continue
    const tag = tagInBerlin(l.created_at)
    const zeile = tage.get(tag) ?? { datum: tag }
    zeile[k] = Number(zeile[k] ?? 0) + 1
    tage.set(tag, zeile)
  }
  const sortierteTage = [...tage.keys()].sort()
  const leadsProTag: Record<string, string | number>[] = []
  if (sortierteTage.length > 0) {
    const ende = new Date(`${sortierteTage.at(-1)}T12:00:00Z`)
    for (let d = new Date(`${sortierteTage[0]}T12:00:00Z`); d <= ende; d.setUTCDate(d.getUTCDate() + 1)) {
      const tag = d.toISOString().slice(0, 10)
      const zeile: Record<string, string | number> = { datum: tag }
      for (const utm of bekannt) zeile[utm] = Number(tage.get(tag)?.[utm] ?? 0)
      leadsProTag.push(zeile)
    }
  }

  return {
    zeitraum: anzeigen.data![0]?.zeitraum ?? "",
    anzeigen: anzeigen.data!.map((a) => ({
      anzeigeId: a.anzeige_id,
      name: a.name,
      format: a.format,
      utmContent: a.utm_content,
      ausgaben: Number(a.ausgaben_eur),
      leadsMeta: a.leads_laut_meta,
      ...zahlen(holen(a.utm_content)),
    })),
    ohneAnzeige: zahlen(holen(null)),
    leadsProTag,
  }
}
