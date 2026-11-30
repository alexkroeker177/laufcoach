// Verwaltet den Calendly-Webhook des Kontos, dem CALENDLY_API_TOKEN gehört.
// Aufruf:
//   bun scripts/calendly-webhook.ts liste
//   bun scripts/calendly-webhook.ts anlegen https://example.com/api/webhooks/calendly
//   bun scripts/calendly-webhook.ts loeschen <webhook-uri>
// Liest CALENDLY_API_TOKEN und CALENDLY_WEBHOOK_SIGNING_KEY aus .env.local (Bun lädt die Datei selbst).

const API = "https://api.calendly.com"
const token = process.env.CALENDLY_API_TOKEN
if (!token) throw new Error("CALENDLY_API_TOKEN fehlt")

async function calendly(pfad: string, init: RequestInit = {}) {
  const antwort = await fetch(pfad.startsWith("http") ? pfad : `${API}${pfad}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
  })
  const text = await antwort.text()
  if (!antwort.ok) throw new Error(`${init.method ?? "GET"} ${pfad}: ${antwort.status} ${text}`)
  return text ? JSON.parse(text) : null
}

const { resource: ich } = await calendly("/users/me")

async function liste() {
  const query = new URLSearchParams({ organization: ich.current_organization, user: ich.uri, scope: "user" })
  const { collection } = await calendly(`/webhook_subscriptions?${query}`)
  if (collection.length === 0) console.log("Keine Webhooks.")
  for (const w of collection) {
    console.log(`${w.state.padEnd(9)} ${w.callback_url}\n          Ereignisse: ${w.events.join(", ")}\n          URI: ${w.uri}`)
  }
}

const [befehl, argument] = process.argv.slice(2)

if (befehl === "liste") {
  await liste()
} else if (befehl === "anlegen") {
  if (!argument?.startsWith("https://")) throw new Error("Bitte eine https-Adresse angeben")
  const schluessel = process.env.CALENDLY_WEBHOOK_SIGNING_KEY
  if (!schluessel) throw new Error("CALENDLY_WEBHOOK_SIGNING_KEY fehlt")
  await calendly("/webhook_subscriptions", {
    method: "POST",
    body: JSON.stringify({
      url: argument,
      events: ["invitee.created", "invitee.canceled"],
      organization: ich.current_organization,
      user: ich.uri,
      scope: "user",
      signing_key: schluessel,
    }),
  })
  console.log("Angelegt.")
  await liste()
} else if (befehl === "loeschen") {
  if (!argument?.startsWith(`${API}/webhook_subscriptions/`)) throw new Error("Bitte die Webhook-URI aus `liste` angeben")
  await calendly(argument, { method: "DELETE" })
  console.log("Gelöscht.")
  await liste()
} else {
  console.log("Befehle: liste | anlegen <https-adresse> | loeschen <webhook-uri>")
}

export {}
