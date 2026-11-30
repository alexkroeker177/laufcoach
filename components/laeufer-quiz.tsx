"use client"

import * as React from "react"

import { speichereLead } from "@/app/actions"
import { CalendlyEmbed } from "@/components/calendly-embed"
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@/components/ui/questionnaire"
import {
  bestimmeTyp,
  CALENDLY_URL,
  laufstand,
  typen,
  zeitProWoche,
  ziele,
  type Choice,
  type QuizAntworten,
} from "@/lib/quiz"

const SCHRITTE = [
  "ziel",
  "laufstand",
  "zeit",
  "verletzungen",
  "vorname",
  "email",
] as const

function Auswahl({ name, title, choices }: { name: string; title: string; choices: Choice[] }) {
  return (
    <QuestionnaireItem name={name} required>
      <QuestionnaireTitle className="text-xl font-semibold sm:text-2xl">
        {title}
      </QuestionnaireTitle>
      <QuestionnaireChoices>
        {choices.map((c) => (
          <QuestionnaireChoice key={c.value} value={c.value} className="text-base sm:text-sm">
            {c.label}
          </QuestionnaireChoice>
        ))}
      </QuestionnaireChoices>
      <QuestionnaireError>Bitte wähle eine Antwort.</QuestionnaireError>
    </QuestionnaireItem>
  )
}

export function LaeuferQuiz() {
  const [schritt, setSchritt] = React.useState<string>(SCHRITTE[0])
  const [antworten, setAntworten] = React.useState<QuizAntworten | null>(null)
  const [speichert, setSpeichert] = React.useState(false)
  const [fehler, setFehler] = React.useState<string | null>(null)

  const index = Math.max(0, SCHRITTE.indexOf(schritt as (typeof SCHRITTE)[number]))
  const fortschritt = ((index + 1) / SCHRITTE.length) * 100

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (speichert) return
    const data = new FormData(event.currentTarget)
    const eingabe: QuizAntworten = {
      ziel: String(data.get("ziel") ?? ""),
      laufstand: String(data.get("laufstand") ?? ""),
      zeit: String(data.get("zeit") ?? ""),
      verletzungen: String(data.get("verletzungen") ?? ""),
      vorname: String(data.get("vorname") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      newsletter: data.get("newsletter") === "ja",
    }

    setFehler(null)
    setSpeichert(true)
    try {
      const ergebnis = await speichereLead(eingabe)
      if (ergebnis.ok) setAntworten(eingabe)
      else setFehler(ergebnis.fehler)
    } catch {
      setFehler("Das hat nicht geklappt. Bitte versuch es noch einmal.")
    } finally {
      setSpeichert(false)
    }
  }

  if (antworten) return <Ergebnis antworten={antworten} />

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="text-xs font-medium text-muted-foreground tabular-nums">
          Frage {index + 1} von {SCHRITTE.length}
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${fortschritt}%` }}
          />
        </div>
      </div>

      <Questionnaire
        shortcuts="letters"
        noValidate={false}
        onItemChange={setSchritt}
        onSubmit={handleSubmit}
        className="gap-6"
      >
        <Auswahl name="ziel" title="Was ist dein Ziel?" choices={ziele} />
        <Auswahl name="laufstand" title="Wie viel läufst du gerade?" choices={laufstand} />
        <Auswahl name="zeit" title="Wie viel Zeit hast du pro Woche?" choices={zeitProWoche} />

        <QuestionnaireItem name="verletzungen">
          <QuestionnaireTitle className="text-xl font-semibold sm:text-2xl">
            Hattest du Verletzungen oder Operationen?
          </QuestionnaireTitle>
          <QuestionnaireInput placeholder="z. B. Knie-OP 2023, Achillessehne" />
          <QuestionnaireError>Schreib kurz etwas dazu oder überspring die Frage.</QuestionnaireError>
        </QuestionnaireItem>

        <QuestionnaireItem name="vorname" required>
          <QuestionnaireTitle className="text-xl font-semibold sm:text-2xl">
            Wie heißt du?
          </QuestionnaireTitle>
          <QuestionnaireInput placeholder="Vorname" autoComplete="given-name" required />
          <QuestionnaireError>Bitte gib deinen Vornamen ein.</QuestionnaireError>
        </QuestionnaireItem>

        <QuestionnaireItem name="email" required>
          <QuestionnaireTitle className="text-xl font-semibold sm:text-2xl">
            Wohin schicken wir deine Auswertung?
          </QuestionnaireTitle>
          <QuestionnaireInput
            type="email"
            placeholder="deine@mail.de"
            autoComplete="email"
            required
          />
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              name="newsletter"
              value="ja"
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>Ja, ich möchte Janas Newsletter mit Lauftipps bekommen.</span>
          </label>
          <QuestionnaireError>Bitte gib deine E-Mail-Adresse ein.</QuestionnaireError>
        </QuestionnaireItem>

        <QuestionnaireActions>
          <QuestionnairePrevious>Zurück</QuestionnairePrevious>
          <QuestionnaireSkip>Überspringen</QuestionnaireSkip>
          <QuestionnaireNext>Weiter</QuestionnaireNext>
          <QuestionnaireSubmit disabled={speichert} aria-busy={speichert}>
            {speichert ? "Wird gespeichert …" : "Auswertung ansehen"}
          </QuestionnaireSubmit>
        </QuestionnaireActions>
      </Questionnaire>

      {fehler && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {fehler}
        </p>
      )}
    </div>
  )
}

function Ergebnis({ antworten }: { antworten: QuizAntworten }) {
  const typ = typen[bestimmeTyp(antworten)]
  const prefill = React.useMemo(
    () => ({ name: antworten.vorname, email: antworten.email }),
    [antworten.vorname, antworten.email]
  )

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Dein Läufertyp: {typ.name}
      </h2>
      <p className="text-base leading-relaxed text-pretty">{typ.auswertung(antworten.vorname)}</p>
      <div className="-mx-5 flex flex-col gap-2 border-t pt-6 sm:mx-0 sm:rounded-xl sm:border">
        <h3 className="px-5 text-lg font-semibold">
          Kostenloses Erstgespräch mit Mara (30 Minuten)
        </h3>
        <CalendlyEmbed url={CALENDLY_URL} prefill={prefill} />
      </div>
    </div>
  )
}
