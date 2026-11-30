"use server"

import {
  bestimmeTyp,
  laufstand,
  zeitProWoche,
  ziele,
  type Choice,
  type QuizAntworten,
} from "@/lib/quiz"
import { supabaseServer } from "@/lib/supabase"

export type LeadErgebnis = { ok: true } | { ok: false; fehler: string }

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

function erlaubt(wert: unknown, choices: Choice[]): wert is string {
  return typeof wert === "string" && choices.some((c) => c.value === wert)
}

function text(wert: unknown, max: number): string {
  return typeof wert === "string" ? wert.trim().slice(0, max) : ""
}

export async function speichereLead(eingabe: QuizAntworten): Promise<LeadErgebnis> {
  const antworten: QuizAntworten = {
    ziel: text(eingabe?.ziel, 40),
    laufstand: text(eingabe?.laufstand, 40),
    zeit: text(eingabe?.zeit, 40),
    verletzungen: text(eingabe?.verletzungen, 500),
    vorname: text(eingabe?.vorname, 80),
    email: text(eingabe?.email, 254).toLowerCase(),
    newsletter: eingabe?.newsletter === true,
  }

  if (
    !erlaubt(antworten.ziel, ziele) ||
    !erlaubt(antworten.laufstand, laufstand) ||
    !erlaubt(antworten.zeit, zeitProWoche) ||
    !antworten.vorname ||
    !EMAIL.test(antworten.email)
  ) {
    return { ok: false, fehler: "Bitte prüf deine Angaben." }
  }

  const { error } = await supabaseServer()
    .from("leads")
    .insert({
      vorname: antworten.vorname,
      email: antworten.email,
      ziel: antworten.ziel,
      laufstand: antworten.laufstand,
      zeit: antworten.zeit,
      verletzungen: antworten.verletzungen || null,
      laeufertyp: bestimmeTyp(antworten),
      newsletter: antworten.newsletter,
    })

  if (error) {
    console.error("Lead konnte nicht gespeichert werden:", error.message)
    return { ok: false, fehler: "Das hat nicht geklappt. Bitte versuch es noch einmal." }
  }

  return { ok: true }
}
