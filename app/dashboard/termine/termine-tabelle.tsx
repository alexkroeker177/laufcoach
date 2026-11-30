"use client"

import type { ColumnDef } from "@tanstack/react-table"

import { DatenTabelle, Sortierbar } from "@/components/daten-tabelle"
import { Badge } from "@/components/ui/badge"
import type { TerminZeile } from "@/lib/dashboard-daten"
import { datumZeit, typLabel } from "@/lib/format"

type Stand = { text: string; variante: "default" | "secondary" | "outline" | "destructive" }

function stand(t: TerminZeile): Stand {
  if (t.status === "umgebucht") return { text: "Umgebucht", variante: "outline" }
  if (t.status === "abgesagt") return { text: "Abgesagt", variante: "outline" }
  if (t.teilnahme === "stattgefunden") return { text: "Stattgefunden", variante: "default" }
  if (t.teilnahme === "nicht_erschienen") return { text: "Nicht erschienen", variante: "destructive" }
  return new Date(t.start_zeit).getTime() > Date.now()
    ? { text: "Geplant", variante: "secondary" }
    : { text: "Ergebnis offen", variante: "secondary" }
}

const spalten: ColumnDef<TerminZeile>[] = [
  {
    id: "termin",
    accessorKey: "start_zeit",
    header: ({ column }) => <Sortierbar column={column} titel="Termin" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums">{datumZeit(row.original.start_zeit)}</span>
    ),
    enableGlobalFilter: false,
  },
  {
    accessorKey: "name",
    header: ({ column }) => <Sortierbar column={column} titel="Name" />,
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
  },
  {
    accessorKey: "email",
    header: "E-Mail",
  },
  {
    id: "stand",
    accessorFn: (t) => stand(t).text,
    header: ({ column }) => <Sortierbar column={column} titel="Stand" />,
    cell: ({ row }) => {
      const s = stand(row.original)
      return <Badge variant={s.variante}>{s.text}</Badge>
    },
  },
  {
    id: "typ",
    accessorFn: (t) => (t.leads ? typLabel(t.leads.laeufertyp) : ""),
    header: "Läufertyp",
    cell: ({ getValue }) =>
      getValue<string>() ? (
        <Badge variant="outline">{getValue<string>()}</Badge>
      ) : (
        <span className="text-muted-foreground">ohne Quiz</span>
      ),
  },
  {
    id: "quelle",
    accessorFn: (t) => t.utm_content ?? t.quelle,
    header: ({ column }) => <Sortierbar column={column} titel="Quelle" />,
  },
  {
    id: "gebucht",
    accessorFn: (t) => t.calendly_erstellt_am ?? "",
    header: ({ column }) => <Sortierbar column={column} titel="Gebucht am" />,
    cell: ({ row }) =>
      row.original.calendly_erstellt_am ? (
        <span className="whitespace-nowrap tabular-nums">
          {datumZeit(row.original.calendly_erstellt_am)}
        </span>
      ) : null,
    enableGlobalFilter: false,
  },
  {
    accessorKey: "antwort",
    header: "Anliegen",
    cell: ({ row }) =>
      row.original.antwort ? (
        <span className="block max-w-64 truncate" title={row.original.antwort}>
          {row.original.antwort}
        </span>
      ) : null,
  },
]

export function TermineTabelle({ termine }: { termine: TerminZeile[] }) {
  return (
    <DatenTabelle
      daten={termine}
      spalten={spalten}
      suchPlatzhalter="Name, Mail oder Stand suchen"
      leerText="Keine Termine gefunden."
      startSortierung={[{ id: "termin", desc: true }]}
    />
  )
}
