import { Suspense } from "react"
import type { Metadata } from "next"

import { AnmeldeFormular } from "@/app/login/anmelde-formular"

export const metadata: Metadata = {
  title: "Anmelden · Jana Pohl Running",
}

const HINWEISE: Record<string, string> = {
  "kein-zugang": "Dieses Konto hat keinen Zugang zum Dashboard.",
}

async function FormularMitHinweis({ searchParams }: { searchParams: Promise<{ fehler?: string }> }) {
  const { fehler } = await searchParams
  return <AnmeldeFormular hinweis={fehler ? (HINWEISE[fehler] ?? null) : null} />
}

export default function LoginSeite({
  searchParams,
}: {
  searchParams: Promise<{ fehler?: string }>
}) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-2xl border bg-background p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Anmelden</h1>
        <Suspense fallback={<AnmeldeFormular hinweis={null} />}>
          <FormularMitHinweis searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  )
}
