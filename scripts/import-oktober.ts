import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { createClient } from "@supabase/supabase-js"

import {
  bestimmeTyp,
  laufstand,
  zeitProWoche,
  ziele,
  type Choice,
} from "../lib/quiz"

const HERKUNFT = "import-2026-10"
const DATEN = join(import.meta.dir, "..", "..", "jana-pohl-daten")
const ersetzen = process.argv.includes("--ersetzen")

const TESTEINTRAEGE = new Set(["test@test.de", "asdf@asdf.de", "jana@janapohl-running.de"])
// Löschwünsche nur als SHA-256 der bereinigten Mail, damit die Adresse nicht im Repo steht.
const LOESCHWUNSCH = new Set(["851007cd4e2b1525ef7706e3f965a1c1b32afeb2a3ba2c1218cb300b289cc6c8"])
const istLoeschwunsch = (email: string) => LOESCHWUNSCH.has(createHash("sha256").update(email).digest("hex"))
const SPAM_DOMAINS = new Set(["sharklasers.com"])

function parseCsv(datei: string): Record<string, string>[] {
  const text = readFileSync(join(DATEN, datei), "utf8").replace(/^﻿/, "")
  const zeilen: string[][] = []
  let feld = ""
  let zeile: string[] = []
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        feld += '"'
        i++
      } else if (c === '"') {
        inQuotes = false
      } else {
        feld += c
      }
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ";") {
      zeile.push(feld)
      feld = ""
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++
      zeile.push(feld)
      if (zeile.some((f) => f.length > 0)) zeilen.push(zeile)
      zeile = []
      feld = ""
    } else {
      feld += c
    }
  }
  if (feld.length > 0 || zeile.length > 0) {
    zeile.push(feld)
    zeilen.push(zeile)
  }
  const [kopf, ...rest] = zeilen
  return rest.map((z) => Object.fromEntries(kopf.map((k, i) => [k, z[i] ?? ""])))
}

function mail(wert: string) {
  return wert.trim().toLowerCase()
}

function euro(wert: string) {
  return Number(wert.trim().replace(/\./g, "").replace(",", "."))
}

function wert(label: string, choices: Choice[]) {
  return choices.find((c) => c.label === label.trim())?.value ?? null
}

function berlinZuUtc(lokal: string): string {
  const [datum, zeit] = lokal.trim().split(" ")
  const [j, m, t] = datum.split("-").map(Number)
  const [h, min] = zeit.split(":").map(Number)
  const alsUtc = Date.UTC(j, m - 1, t, h, min)
  const offset = (instant: number) => {
    const teil = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Berlin",
      timeZoneName: "longOffset",
    })
      .formatToParts(new Date(instant))
      .find((p) => p.type === "timeZoneName")?.value
    const treffer = teil?.match(/GMT([+-])(\d{2}):(\d{2})/)
    if (!treffer) return 0
    const minuten = Number(treffer[2]) * 60 + Number(treffer[3])
    return (treffer[1] === "+" ? 1 : -1) * minuten * 60_000
  }
  let utc = alsUtc - offset(alsUtc)
  utc = alsUtc - offset(utc)
  return new Date(utc).toISOString()
}

function ohneVerletzung(text: string) {
  const t = text.trim()
  return /^(nein|keine?|-+)?$/i.test(t) ? "" : t
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL und SUPABASE_SECRET_KEY fehlen")
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

async function pruefe<T>(schritt: string, p: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const { data, error } = await p
  if (error) throw new Error(`${schritt}: ${error.message}`)
  return data
}

const { count, error: bestandFehler } = await db
  .from("leads")
  .select("id", { count: "exact", head: true })
  .eq("herkunft", HERKUNFT)
if (bestandFehler) throw new Error(`Bestand prüfen: ${bestandFehler.message}`)
if ((count ?? 0) > 0 && !ersetzen) {
  console.log(`Import ist schon da (${count} Leads). Mit --ersetzen neu einspielen.`)
  process.exit(0)
}
if (ersetzen) {
  await pruefe("Verkäufe löschen", db.from("verkaeufe").delete().eq("herkunft", HERKUNFT))
  await pruefe("Termine löschen", db.from("termine").delete().eq("herkunft", HERKUNFT))
  await pruefe("Leads löschen", db.from("leads").delete().eq("herkunft", HERKUNFT))
  await pruefe("Anzeigen löschen", db.from("anzeigen").delete().neq("anzeige_id", ""))
}

const anzeigen = parseCsv("meta-anzeigen.csv").map((z) => ({
  anzeige_id: z.anzeige_id.trim(),
  name: z.anzeige.trim(),
  format: z.format.trim(),
  utm_content: z.utm_content.trim(),
  ausgaben_eur: euro(z.ausgaben_eur),
  leads_laut_meta: Number(z.leads_laut_meta),
  zeitraum: "Oktober 2026",
}))
await pruefe("Anzeigen speichern", db.from("anzeigen").insert(anzeigen))

const zaehler = { zeilen: 0, test: 0, loeschwunsch: 0, spam: 0, dublette: 0, ungueltig: 0 }
const ersterEintrag = new Map<string, Record<string, string>>()
for (const z of parseCsv("leads.csv").sort((a, b) => a.eingegangen.localeCompare(b.eingegangen))) {
  zaehler.zeilen++
  const email = mail(z.email)
  if (TESTEINTRAEGE.has(email)) zaehler.test++
  else if (istLoeschwunsch(email)) zaehler.loeschwunsch++
  else if (SPAM_DOMAINS.has(email.split("@")[1] ?? "")) zaehler.spam++
  else if (ersterEintrag.has(email)) zaehler.dublette++
  else ersterEintrag.set(email, z)
}

const leads = []
for (const [email, z] of ersterEintrag) {
  const antworten = {
    ziel: wert(z.ziel, ziele),
    laufstand: wert(z.erfahrung, laufstand),
    zeit: wert(z.zeit_pro_woche, zeitProWoche),
    verletzungen: ohneVerletzung(z.verletzungen),
  }
  if (!antworten.ziel || !antworten.laufstand || !antworten.zeit || !z.vorname.trim()) {
    zaehler.ungueltig++
    continue
  }
  leads.push({
    created_at: berlinZuUtc(z.eingegangen),
    vorname: z.vorname.trim(),
    nachname: z.nachname.trim() || null,
    email,
    ziel: antworten.ziel,
    laufstand: antworten.laufstand,
    zeit: antworten.zeit,
    verletzungen: antworten.verletzungen || null,
    laeufertyp: bestimmeTyp({
      ziel: antworten.ziel,
      laufstand: antworten.laufstand,
      zeit: antworten.zeit,
      verletzungen: antworten.verletzungen,
      vorname: z.vorname,
      email,
      newsletter: false,
    }),
    newsletter: z.newsletter.trim() === "ja",
    utm_source: z.utm_source.trim() || null,
    utm_campaign: z.utm_campaign.trim() || null,
    utm_content: z.utm_content.trim() || null,
    herkunft: HERKUNFT,
  })
}
const gespeicherteLeads = await pruefe(
  "Leads speichern",
  db.from("leads").insert(leads).select("id, email, utm_source, utm_campaign, utm_content")
)
const leadNachMail = new Map((gespeicherteLeads ?? []).map((l) => [l.email, l]))

const terminZeilen = parseCsv("termine.csv").filter((z) => !istLoeschwunsch(mail(z.email)))
const termine = terminZeilen.map((z, i) => {
  const email = mail(z.email)
  const lead = leadNachMail.get(email)
  const status = z.status.trim()
  const start = new Date(z.termin_utc.trim())
  const nachfolger =
    status === "abgesagt"
      ? terminZeilen.findIndex(
          (n, j) =>
            j !== i &&
            mail(n.email) === email &&
            n.gebucht_am_utc === z.gebucht_am_utc &&
            n.status.trim() !== "abgesagt"
        )
      : -1
  return {
    invitee_uri: `${HERKUNFT}/termin-${i + 1}`,
    event_uri: `${HERKUNFT}/termin-${i + 1}`,
    event_name: z.event.trim(),
    start_zeit: start.toISOString(),
    end_zeit: new Date(start.getTime() + 30 * 60_000).toISOString(),
    name: z.name.trim(),
    email,
    utm_source: lead?.utm_source ?? null,
    utm_campaign: lead?.utm_campaign ?? null,
    utm_content: lead?.utm_content ?? null,
    status: nachfolger >= 0 ? "umgebucht" : status === "abgesagt" ? "abgesagt" : "aktiv",
    neuer_invitee_uri: nachfolger >= 0 ? `${HERKUNFT}/termin-${nachfolger + 1}` : null,
    teilnahme:
      status === "stattgefunden"
        ? "stattgefunden"
        : status === "nicht erschienen"
          ? "nicht_erschienen"
          : null,
    lead_id: lead?.id ?? null,
    calendly_erstellt_am: new Date(z.gebucht_am_utc.trim()).toISOString(),
    herkunft: HERKUNFT,
  }
})
await pruefe("Termine speichern", db.from("termine").insert(termine))

const verkaeufe = parseCsv("verkaeufe.csv").map((z) => {
  const email = mail(z.email)
  return {
    datum: z.datum.trim(),
    kunde: z.kunde.trim(),
    email,
    produkt: z.produkt.trim(),
    preis_eur: euro(z.preis_eur),
    zahlungsart: z.zahlungsart.trim(),
    bezahlt_eur: euro(z.bisher_bezahlt_eur),
    lead_id: leadNachMail.get(email)?.id ?? null,
    herkunft: HERKUNFT,
  }
})
await pruefe("Verkäufe speichern", db.from("verkaeufe").insert(verkaeufe))

console.log({
  ...zaehler,
  leadsGespeichert: leads.length,
  termineGespeichert: termine.length,
  termineOhneLead: termine.filter((t) => !t.lead_id).map((t) => t.name),
  verkaeufeGespeichert: verkaeufe.length,
  verkaeufeOhneLead: verkaeufe.filter((v) => !v.lead_id).map((v) => v.kunde),
  anzeigen: anzeigen.length,
})
