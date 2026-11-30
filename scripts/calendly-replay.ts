// Spielt die aufgezeichneten Calendly-Zustellungen aus Janas Daten durch die echte Route.
// Schreibt in die Tabelle `termine` des verbundenen Supabase-Projekts.
// Aufruf: bun --conditions=react-server scripts/calendly-replay.ts [pfad/zu/jana-pohl-daten]

import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const daten = process.argv[2] ?? join(import.meta.dir, "../../jana-pohl-daten")
const ordner = join(daten, "calendly-webhooks")

const mail = readFileSync(join(daten, "posteingang.md"), "utf8")
const schluessel = mail.match(/Signaturschlüssel:\s*(\S+)/)?.[1]
if (!schluessel) throw new Error("Signaturschlüssel nicht in posteingang.md gefunden")

process.env.CALENDLY_WEBHOOK_SIGNING_KEY = schluessel
process.env.CALENDLY_SIGNATUR_TOLERANZ_SEK = "0"

const { POST } = await import("../app/api/webhooks/calendly/route")

for (const datei of readdirSync(ordner).filter((d) => d.endsWith(".json")).sort()) {
  const aufnahme = JSON.parse(readFileSync(join(ordner, datei), "utf8"))
  const antwort = await POST(
    new Request("http://localhost/api/webhooks/calendly", {
      method: "POST",
      headers: aufnahme.headers,
      body: aufnahme.body,
    }),
  )
  const { ergebnis } = await antwort.json()
  console.log(`${datei.padEnd(26)} ${antwort.status} ${ergebnis}`)
}
