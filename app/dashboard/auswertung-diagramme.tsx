"use client"

import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

const SERIEN = [
  { light: "#257de0", dark: "#338ced" },
  { light: "#f47230", dark: "#e76624" },
  { light: "#00b894", dark: "#00a888" },
  { light: "#f2a600", dark: "#d28e05" },
]

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" })
const tagKurz = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", timeZone: "UTC" })

export type AnzeigeKurz = { utm: string; id: string; name: string }

export function KennzahlProAnzeige({
  titel,
  daten,
}: {
  titel: string
  daten: { id: string; name: string; wert: number }[]
}) {
  const config = {
    wert: { label: titel, theme: SERIEN[0] },
  } satisfies ChartConfig

  return (
    <Card>
      <CardHeader>
        <CardTitle>{titel}</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="aspect-auto h-56 w-full">
          <BarChart data={daten} margin={{ top: 24, left: 4, right: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="id" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis hide />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideIndicator
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.name ?? ""}
                  formatter={(value) => euro.format(Number(value))}
                />
              }
            />
            <Bar dataKey="wert" fill="var(--color-wert)" radius={[4, 4, 0, 0]} maxBarSize={56}>
              <LabelList
                dataKey="wert"
                position="top"
                className="fill-foreground text-xs tabular-nums"
                formatter={(value: unknown) => euro.format(Number(value))}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

export function LeadsProTag({
  daten,
  anzeigen,
}: {
  daten: Record<string, string | number>[]
  anzeigen: AnzeigeKurz[]
}) {
  const config = Object.fromEntries(
    anzeigen.map((a, i) => [a.utm, { label: `${a.id} ${a.name}`, theme: SERIEN[i % SERIEN.length] }])
  ) satisfies ChartConfig

  return (
    <Card>
      <CardHeader>
        <CardTitle>Leads pro Tag nach Anzeige</CardTitle>
      </CardHeader>
      <CardContent className="px-2 sm:px-6">
        <ChartContainer config={config} className="aspect-auto h-72 w-full">
          <BarChart data={daten} margin={{ left: 4, right: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="datum"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={24}
              tickFormatter={(v) => tagKurz.format(new Date(`${v}T12:00:00Z`))}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
            <ChartTooltip
              cursor={{ fillOpacity: 0.4 }}
              content={
                <ChartTooltipContent
                  labelFormatter={(v) => tagKurz.format(new Date(`${v}T12:00:00Z`))}
                  indicator="dot"
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            {anzeigen.map((a, i) => (
              <Bar
                key={a.utm}
                dataKey={a.utm}
                stackId="leads"
                fill={`var(--color-${a.utm})`}
                stroke="var(--card)"
                strokeWidth={1}
                radius={i === anzeigen.length - 1 ? [4, 4, 0, 0] : 0}
              />
            ))}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
