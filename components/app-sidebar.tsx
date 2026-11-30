"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { CalendarDaysIcon, ChartColumnIcon, FootprintsIcon, UsersIcon } from "lucide-react"

import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
} from "@/components/ui/sidebar"
import type { Teammitglied } from "@/lib/auth"

const NAVIGATION = [
  { titel: "Anzeigen", url: "/dashboard", icon: ChartColumnIcon, nurAdmin: true },
  { titel: "Leads", url: "/dashboard/leads", icon: UsersIcon, nurAdmin: false },
  { titel: "Termine", url: "/dashboard/termine", icon: CalendarDaysIcon, nurAdmin: false },
]

export function AppSidebar({
  mitglied,
  ...props
}: React.ComponentProps<typeof Sidebar> & { mitglied?: Teammitglied }) {
  const pfad = usePathname()
  const eintraege = NAVIGATION.filter((e) => !e.nurAdmin || mitglied?.rolle === "admin")

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link href="/dashboard" />}
            >
              <FootprintsIcon className="size-5!" />
              <span className="text-base font-semibold">Jana Pohl Running</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {mitglied
                ? eintraege.map((e) => (
                    <SidebarMenuItem key={e.url}>
                      <SidebarMenuButton
                        tooltip={e.titel}
                        isActive={pfad === e.url}
                        render={<Link href={e.url} />}
                      >
                        <e.icon />
                        <span>{e.titel}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))
                : NAVIGATION.map((e) => (
                    <SidebarMenuItem key={e.url}>
                      <SidebarMenuSkeleton showIcon />
                    </SidebarMenuItem>
                  ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>{mitglied && <NavUser mitglied={mitglied} />}</SidebarFooter>
    </Sidebar>
  )
}
