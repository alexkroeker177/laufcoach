import { Suspense } from "react"
import type { Metadata } from "next"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { aktuellesMitglied } from "@/lib/auth"

export const metadata: Metadata = {
  title: "Dashboard · Jana Pohl Running",
}

async function SidebarMitMitglied() {
  const mitglied = await aktuellesMitglied()
  return <AppSidebar variant="inset" mitglied={mitglied} />
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 64)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as React.CSSProperties
        }
      >
        <Suspense fallback={<AppSidebar variant="inset" />}>
          <SidebarMitMitglied />
        </Suspense>
        <SidebarInset>{children}</SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
