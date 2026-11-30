"use server"

import { redirect } from "next/navigation"

import { supabaseMitSitzung } from "@/lib/auth"

export type AnmeldeZustand = { fehler: string | null }

export async function anmelden(_: AnmeldeZustand, formData: FormData): Promise<AnmeldeZustand> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const passwort = String(formData.get("passwort") ?? "")
  if (!email || !passwort) return { fehler: "Bitte E-Mail und Passwort eingeben." }

  const supabase = await supabaseMitSitzung()
  const { error } = await supabase.auth.signInWithPassword({ email, password: passwort })
  if (error) return { fehler: "E-Mail oder Passwort stimmt nicht." }

  redirect("/dashboard")
}

export async function abmelden() {
  const supabase = await supabaseMitSitzung()
  await supabase.auth.signOut()
  redirect("/login")
}
