"use client"

import type { ColumnDef } from "@tanstack/react-table"

import { DatenTabelle, Sortierbar } from "@/components/daten-tabelle"
import { Badge } from "@/components/ui/badge"
import type { LeadZeile } from "@/lib/dashboard-daten"
import { datumZeit, laufstandLabel, typLabel, zeitLabel, zielLabel } from "@/lib/format"

const spalten: ColumnDef<LeadZeile>[] = [
  {
    id: "eingang",
    accessorKey: "created_at",
    header: ({ column }) => <Sortierbar column={column} titel="Eingang" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums">{datumZeit(row.original.created_at)}</span>
    ),
    enableGlobalFilter: false,
  },
  {
    id: "name",
    accessorFn: (l) => [l.vorname, l.nachname].filter(Boolean).join(" "),
    header: ({ column }) => <Sortierbar column={column} titel="Name" />,
    cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span>,
  },
  {
    accessorKey: "email",
    header: "E-Mail",
  },
  {
    id: "ziel",
    accessorFn: (l) => zielLabel(l.ziel),
    header: ({ column }) => <Sortierbar column={column} titel="Ziel" />,
  },
  {
    id: "laufstand",
    accessorFn: (l) => laufstandLabel(l.laufstand),
    header: "Laufstand",
  },
  {
    id: "zeit",
    accessorFn: (l) => zeitLabel(l.zeit),
    header: "Zeit pro Woche",
  },
  {
    id: "typ",
    accessorFn: (l) => typLabel(l.laeufertyp),
    header: ({ column }) => <Sortierbar column={column} titel="Läufertyp" />,
    cell: ({ getValue }) => <Badge variant="outline">{getValue<string>()}</Badge>,
  },
  {
    accessorKey: "verletzungen",
    header: "Verletzungen",
    cell: ({ row }) =>
      row.original.verletzungen ? (
        <span className="block max-w-56 truncate" title={row.original.verletzungen}>
          {row.original.verletzungen}
        </span>
      ) : (
        <span className="text-muted-foreground">keine</span>
      ),
  },
  {
    id: "anzeige",
    accessorFn: (l) => l.utm_content ?? "",
    header: ({ column }) => <Sortierbar column={column} titel="Anzeige" />,
    cell: ({ getValue }) =>
      getValue<string>() || <span className="text-muted-foreground">ohne</span>,
  },
  {
    id: "newsletter",
    accessorFn: (l) => (l.newsletter ? "Ja" : "Nein"),
    header: "Newsletter",
    enableGlobalFilter: false,
  },
]

export function LeadsTabelle({ leads }: { leads: LeadZeile[] }) {
  return (
    <DatenTabelle
      daten={leads}
      spalten={spalten}
      suchPlatzhalter="Name, Mail, Ziel oder Typ suchen"
      leerText="Keine Leads gefunden."
      startSortierung={[{ id: "eingang", desc: true }]}
    />
  )
}
