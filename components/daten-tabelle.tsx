"use client"

import * as React from "react"
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function Sortierbar<T>({ column, titel }: { column: Column<T>; titel: string }) {
  const richtung = column.getIsSorted()
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2.5 h-8 px-2.5"
      onClick={() => column.toggleSorting(richtung === "asc")}
    >
      {titel}
      {richtung === "asc" ? (
        <ArrowUpIcon />
      ) : richtung === "desc" ? (
        <ArrowDownIcon />
      ) : (
        <ArrowUpDownIcon className="opacity-40" />
      )}
    </Button>
  )
}

export function DatenTabelle<T>({
  daten,
  spalten,
  suchPlatzhalter,
  leerText,
  startSortierung = [],
  filter,
}: {
  daten: T[]
  spalten: ColumnDef<T>[]
  suchPlatzhalter: string
  leerText: string
  startSortierung?: SortingState
  filter?: React.ReactNode
}) {
  const [sortierung, setSortierung] = React.useState<SortingState>(startSortierung)
  const [suche, setSuche] = React.useState("")

  const tabelle = useReactTable({
    data: daten,
    columns: spalten,
    state: { sorting: sortierung, globalFilter: suche },
    onSortingChange: setSortierung,
    onGlobalFilterChange: setSuche,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 25 } },
  })

  const gefiltert = tabelle.getFilteredRowModel().rows.length
  const { pageIndex, pageSize } = tabelle.getState().pagination
  const von = gefiltert === 0 ? 0 : pageIndex * pageSize + 1
  const bis = Math.min((pageIndex + 1) * pageSize, gefiltert)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          value={suche}
          onChange={(e) => setSuche(e.target.value)}
          placeholder={suchPlatzhalter}
          aria-label={suchPlatzhalter}
          className="sm:max-w-xs"
        />
        {filter}
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            {tabelle.getHeaderGroups().map((gruppe) => (
              <TableRow key={gruppe.id}>
                {gruppe.headers.map((kopf) => (
                  <TableHead key={kopf.id} className="whitespace-nowrap">
                    {kopf.isPlaceholder
                      ? null
                      : flexRender(kopf.column.columnDef.header, kopf.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {tabelle.getRowModel().rows.length ? (
              tabelle.getRowModel().rows.map((zeile) => (
                <TableRow key={zeile.id}>
                  {zeile.getVisibleCells().map((zelle) => (
                    <TableCell key={zelle.id}>
                      {flexRender(zelle.column.columnDef.cell, zelle.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={spalten.length} className="h-24 text-center text-muted-foreground">
                  {leerText}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <span className="tabular-nums">
          {von} bis {bis} von {gefiltert}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => tabelle.previousPage()}
            disabled={!tabelle.getCanPreviousPage()}
          >
            Zurück
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => tabelle.nextPage()}
            disabled={!tabelle.getCanNextPage()}
          >
            Weiter
          </Button>
        </div>
      </div>
    </div>
  )
}
