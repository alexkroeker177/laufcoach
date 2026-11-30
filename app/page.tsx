import { LaeuferQuiz } from "@/components/laeufer-quiz"

export default function Home() {
  return (
    <main className="flex flex-1 justify-center bg-muted/30 px-4 py-10 sm:items-center sm:py-16">
      <div className="flex w-full max-w-xl flex-col gap-8">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcher Läufertyp bist du?
        </h1>
        <div className="rounded-2xl border bg-background p-5 shadow-sm sm:p-8">
          <LaeuferQuiz />
        </div>
      </div>
    </main>
  )
}
