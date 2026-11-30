import { describe, expect, test } from "bun:test"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

import { leseEreignis } from "./payload"
import { pruefeSignatur } from "./signatur"
import { zuTermin } from "./verarbeitung"

const DATEN = process.env.JANA_DATEN ?? join(import.meta.dir, "../../../jana-pohl-daten")
const ORDNER = join(DATEN, "calendly-webhooks")
const vorhanden = existsSync(ORDNER) && existsSync(join(DATEN, "posteingang.md"))

type Aufnahme = { headers: Record<string, string>; body: string }

function laden(): Map<string, Aufnahme> {
  const dateien = readdirSync(ORDNER).filter((d) => d.endsWith(".json")).sort()
  return new Map(dateien.map((d) => [d.slice(0, 2), JSON.parse(readFileSync(join(ORDNER, d), "utf8"))]))
}

function kevinsSchluessel(): string {
  const mail = readFileSync(join(DATEN, "posteingang.md"), "utf8")
  const treffer = mail.match(/Signaturschlüssel:\s*(\S+)/)
  if (!treffer) throw new Error("Signaturschlüssel nicht in posteingang.md gefunden")
  return treffer[1]
}

function zeitstempel(header: string): number {
  return Number(header.match(/t=(\d+)/)![1])
}

function bytes(text: string) {
  return new TextEncoder().encode(text)
}

describe.skipIf(!vorhanden)("Calendly-Webhooks aus Janas Daten", () => {
  const aufnahmen = vorhanden ? laden() : new Map<string, Aufnahme>()
  const schluessel = vorhanden ? kevinsSchluessel() : ""

  function pruefe(nr: string, jetzt?: number) {
    const a = aufnahmen.get(nr)!
    const header = a.headers["calendly-webhook-signature"]
    return pruefeSignatur(bytes(a.body), header, schluessel, {
      jetztSek: jetzt ?? zeitstempel(header),
      toleranzSek: 180,
    })
  }

  function termin(nr: string) {
    const gelesen = leseEreignis(aufnahmen.get(nr)!.body)
    if (!gelesen.ok) throw new Error(`${nr}: ${gelesen.grund}`)
    return zuTermin(gelesen.ereignis)
  }

  test.each(["01", "02", "03", "04", "05", "06", "07", "10"])("%s ist gültig signiert", (nr) => {
    expect(pruefe(nr)).toEqual({ ok: true })
  })

  test.each(["08", "09"])("%s hat eine falsche Signatur", (nr) => {
    expect(pruefe(nr)).toEqual({ ok: false, grund: "falsch" })
  })

  test("alte Zustellung wird mit echter Uhrzeit abgelehnt", () => {
    expect(pruefe("01", Math.floor(Date.now() / 1000))).toEqual({ ok: false, grund: "zu-alt" })
  })

  test("veränderter Body fällt durch", () => {
    const a = aufnahmen.get("05")!
    const header = a.headers["calendly-webhook-signature"]
    const ergebnis = pruefeSignatur(bytes(a.body.replace("Erstgespr", "Erstgespr ")), header, schluessel, {
      jetztSek: zeitstempel(header),
      toleranzSek: 180,
    })
    expect(ergebnis).toEqual({ ok: false, grund: "falsch" })
  })

  test("01 und 02 sind dieselbe Buchung", () => {
    expect(termin("01").inviteeUri).toBe(termin("02").inviteeUri)
    expect(termin("01").status).toBe("aktiv")
  })

  test("03 ist eine Absage mit Grund, 04 die Buchung dazu", () => {
    const absage = termin("03")
    expect(absage.status).toBe("abgesagt")
    expect(absage.absagegrund).toBe("Passt zeitlich doch nicht")
    expect(termin("04").inviteeUri).toBe(absage.inviteeUri)
  })

  test("06 kommt ohne UTM-Werte", () => {
    expect(termin("06").utm).toEqual({ source: null, campaign: null, content: null })
  })

  test("07 behält Script-Text als reinen Text", () => {
    const t = termin("07")
    expect(`${t.name} ${t.antwort}`).toContain("<")
  })

  test("10 wird als Absage gespeichert", () => {
    expect(termin("10").status).toBe("abgesagt")
  })

  test("Absage mit rescheduled ist eine Umbuchung", () => {
    const body = JSON.parse(aufnahmen.get("03")!.body)
    body.payload.rescheduled = true
    const gelesen = leseEreignis(JSON.stringify(body))
    if (!gelesen.ok) throw new Error(gelesen.grund)
    expect(zuTermin(gelesen.ereignis).status).toBe("umgebucht")
  })
})

describe("Signatur-Header", () => {
  const leer = new Uint8Array()
  const optionen = { jetztSek: 0, toleranzSek: 0 }

  test("fehlt", () => {
    expect(pruefeSignatur(leer, null, "x", optionen)).toEqual({ ok: false, grund: "header-fehlt" })
  })

  test("kaputt", () => {
    expect(pruefeSignatur(leer, "v1=abc", "x", optionen)).toEqual({ ok: false, grund: "header-kaputt" })
    expect(pruefeSignatur(leer, "t=12,v1=", "x", optionen)).toEqual({ ok: false, grund: "header-kaputt" })
  })

  test("keine gültige Hex-Signatur", () => {
    expect(pruefeSignatur(leer, "t=12,v1=zz", "x", optionen)).toEqual({ ok: false, grund: "falsch" })
  })
})

describe("Payload", () => {
  test("kein JSON", () => {
    expect(leseEreignis("{kaputt")).toEqual({ ok: false, grund: "kein-json" })
  })

  test("anderes Ereignis", () => {
    expect(leseEreignis('{"event":"routing_form_submission.created"}')).toEqual({
      ok: false,
      grund: "unbekanntes-ereignis",
    })
  })

  test("Pflichtfelder fehlen", () => {
    expect(leseEreignis('{"event":"invitee.created","payload":{}}')).toEqual({
      ok: false,
      grund: "felder-fehlen",
    })
  })
})
