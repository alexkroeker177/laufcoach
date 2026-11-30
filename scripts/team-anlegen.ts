import { appendFileSync } from "node:fs"
import { join } from "node:path"
import { randomBytes } from "node:crypto"

import { createClient } from "@supabase/supabase-js"

const TEAM = [
  { email: "jana@janapohl-running.de", name: "Jana Pohl", rolle: "admin", env: "DEMO_JANA_PASSWORT" },
  { email: "mara@janapohl-running.de", name: "Mara", rolle: "employee", env: "DEMO_MARA_PASSWORT" },
] as const

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL und SUPABASE_SECRET_KEY fehlen")
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

const { data: liste, error: listenFehler } = await db.auth.admin.listUsers()
if (listenFehler) throw new Error(listenFehler.message)

for (const person of TEAM) {
  let id = liste.users.find((u) => u.email === person.email)?.id
  if (!id) {
    const passwort = randomBytes(12).toString("base64url")
    const { data, error } = await db.auth.admin.createUser({
      email: person.email,
      password: passwort,
      email_confirm: true,
      user_metadata: { display_name: person.name },
    })
    if (error) throw new Error(`${person.email}: ${error.message}`)
    id = data.user.id
    appendFileSync(join(import.meta.dir, "..", ".env.local"), `\n${person.env}=${passwort}\n`)
    console.log(`${person.email} angelegt, Passwort steht als ${person.env} in .env.local`)
  } else {
    console.log(`${person.email} gab es schon`)
  }

  const { error } = await db
    .from("profiles")
    .update({ role: person.rolle, display_name: person.name })
    .eq("id", id)
  if (error) throw new Error(`Profil ${person.email}: ${error.message}`)
}
