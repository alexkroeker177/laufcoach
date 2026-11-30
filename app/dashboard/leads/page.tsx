import { Suspense } from "react"

import { LeadsTabelle } from "@/app/dashboard/leads/leads-tabelle"
import { SiteHeader } from "@/components/site-header"
import { Skeleton } from "@/components/ui/skeleton"
import { ladeLeads } from "@/lib/dashboard-daten"

async function Leads() {
  const leads = await ladeLeads()
  return <LeadsTabelle leads={leads} />
}

export default function LeadsSeite() {
  return (
    <>
      <SiteHeader titel="Leads" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
          <Leads />
        </Suspense>
      </div>
    </>
  )
}
