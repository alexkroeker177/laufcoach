"use client"

import { useActionState } from "react"

import { anmelden } from "@/app/login/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function AnmeldeFormular({ hinweis }: { hinweis: string | null }) {
  const [zustand, aktion, laeuft] = useActionState(anmelden, { fehler: null })
  const fehler = zustand.fehler ?? hinweis

  return (
    <form action={aktion} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">E-Mail</Label>
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="passwort">Passwort</Label>
        <Input
          id="passwort"
          name="passwort"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {fehler && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {fehler}
        </p>
      )}
      <Button type="submit" disabled={laeuft} aria-busy={laeuft}>
        {laeuft ? "Wird angemeldet …" : "Anmelden"}
      </Button>
    </form>
  )
}
