import { Suspense } from "react"

import { TermineTabelle } from "@/app/dashboard/termine/termine-tabelle"
import { SiteHeader } from "@/components/site-header"
import { Skeleton } from "@/components/ui/skeleton"
import { ladeTermine } from "@/lib/dashboard-daten"

async function Termine() {
  const termine = await ladeTermine()
  return <TermineTabelle termine={termine} />
}

export default function TermineSeite() {
  return (
    <>
      <SiteHeader titel="Termine" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
          <Termine />
        </Suspense>
      </div>
    </>
  )
}
