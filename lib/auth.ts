import "server-only"

import { cache } from "react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { createServerClient } from "@supabase/ssr"

export type Rolle = "admin" | "employee"

export type Teammitglied = {
  id: string
  email: string
  name: string
  rolle: Rolle
}

export async function supabaseMitSitzung() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL und NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY fehlen")
  }
  const cookieStore = await cookies()
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (neu) => {
        try {
          neu.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {}
      },
    },
  })
}

export const aktuellesMitglied = cache(async (): Promise<Teammitglied> => {
  const supabase = await supabaseMitSitzung()
  const { data: claims } = await supabase.auth.getClaims()
  const id = claims?.claims.sub
  if (!id) redirect("/login")

  const { data: profil } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", id)
    .maybeSingle()
  if (!profil) redirect("/login?fehler=kein-zugang")

  const email = typeof claims.claims.email === "string" ? claims.claims.email : ""
  return {
    id,
    email,
    name: profil.display_name ?? email,
    rolle: profil.role as Rolle,
  }
})

export async function nurAdmin(): Promise<Teammitglied> {
  const mitglied = await aktuellesMitglied()
  if (mitglied.rolle !== "admin") redirect("/dashboard/leads")
  return mitglied
}
