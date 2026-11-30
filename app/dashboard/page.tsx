import { Suspense } from "react"

import { KennzahlProAnzeige, LeadsProTag } from "@/app/dashboard/auswertung-diagramme"
import { SiteHeader } from "@/components/site-header"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ladeAuswertung, type AnzeigenWerte } from "@/lib/dashboard-daten"
import { euro } from "@/lib/format"

const zahl = new Intl.NumberFormat("de-DE")
const teilen = (a: number, b: number) => (b > 0 ? a / b : null)
const oderStrich = (wert: number | null, format: (n: number) => string) =>
  wert === null ? "–" : format(wert)

function spitze(anzeigen: AnzeigenWerte[], wert: (a: AnzeigenWerte) => number | null, kleinster = false) {
  const mitWert = anzeigen
    .map((a) => ({ a, w: wert(a) }))
    .filter((x): x is { a: AnzeigenWerte; w: number } => x.w !== null)
  if (mitWert.length === 0) return null
  const ziel = kleinster ? Math.min(...mitWert.map((x) => x.w)) : Math.max(...mitWert.map((x) => x.w))
  if (!kleinster && ziel === 0) return null
  return { namen: mitWert.filter((x) => x.w === ziel).map((x) => `${x.a.anzeigeId} ${x.a.name}`), wert: ziel }
}

async function Auswertung() {
  const { anzeigen, ohneAnzeige, leadsProTag, zeitraum } = await ladeAuswertung()

  const summe = (f: (a: AnzeigenWerte) => number) => anzeigen.reduce((s, a) => s + f(a), 0)
  const ausgaben = summe((a) => a.ausgaben)
  const leadsMeta = summe((a) => a.leadsMeta)
  const leadsQuiz = summe((a) => a.leadsQuiz)
  const termine = summe((a) => a.termine) + ohneAnzeige.termine
  const gespraeche = summe((a) => a.gespraeche) + ohneAnzeige.gespraeche
  const kaeufe = summe((a) => a.kaeufe) + ohneAnzeige.kaeufe
  const umsatz = summe((a) => a.umsatz) + ohneAnzeige.umsatz
  const bezahlt = summe((a) => a.bezahlt) + ohneAnzeige.bezahlt
  const kaeufeAusAnzeigen = summe((a) => a.kaeufe)

  const antworten = [
    { frage: "Meiste Leads", treffer: spitze(anzeigen, (a) => a.leadsQuiz), format: zahl.format },
    {
      frage: "Günstigste Leads",
      treffer: spitze(anzeigen, (a) => teilen(a.ausgaben, a.leadsQuiz), true),
      format: (n: number) => `${euro(n)} pro Lead`,
    },
    { frage: "Meiste Termine", treffer: spitze(anzeigen, (a) => a.termine), format: zahl.format },
    { frage: "Meiste Gespräche", treffer: spitze(anzeigen, (a) => a.gespraeche), format: zahl.format },
    { frage: "Meiste Käufe", treffer: spitze(anzeigen, (a) => a.kaeufe), format: zahl.format },
    {
      frage: "Meister Umsatz pro 1 € Werbung",
      treffer: spitze(anzeigen, (a) => teilen(a.umsatz, a.ausgaben)),
      format: (n: number) => euro(n),
    },
  ]

  const kpis = [
    {
      titel: "Werbeausgaben",
      wert: euro(ausgaben, true),
      fuss: `${oderStrich(teilen(ausgaben, kaeufeAusAnzeigen), (n) => euro(n, true))} pro Kauf aus Anzeigen`,
    },
    {
      titel: "Leads aus Anzeigen",
      wert: zahl.format(leadsQuiz),
      fuss: `Meta meldet ${zahl.format(leadsMeta)}. Gezählt sind echte Quiz-Einträge.`,
    },
    {
      titel: "Erstgespräche",
      wert: zahl.format(gespraeche),
      fuss: `${zahl.format(termine)} Personen haben einen Termin gebucht`,
    },
    {
      titel: "Umsatz",
      wert: euro(umsatz, true),
      fuss: `${zahl.format(kaeufe)} Käufe, davon ${euro(bezahlt)} bezahlt`,
    },
  ]

  return (
    <>
      <div className="grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
        {kpis.map((k) => (
          <Card key={k.titel} className="@container/card">
            <CardHeader>
              <CardDescription>{k.titel}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                {k.wert}
              </CardTitle>
            </CardHeader>
            <CardFooter className="text-sm text-muted-foreground">{k.fuss}</CardFooter>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Auf einen Blick ({zeitraum})</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
            {antworten.map((a) => (
              <div key={a.frage} className="flex flex-col gap-0.5 border-l-2 pl-3">
                <dt className="text-sm text-muted-foreground">{a.frage}</dt>
                <dd className="font-medium">
                  {a.treffer ? (
                    <>
                      {a.treffer.namen.join(", ")}{" "}
                      <span className="text-muted-foreground tabular-nums">
                        ({a.format(a.treffer.wert)})
                      </span>
                    </>
                  ) : (
                    "noch keine Daten"
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-4 @3xl/main:grid-cols-2">
        <KennzahlProAnzeige
          titel="Kosten pro Lead"
          daten={anzeigen.map((a) => ({
            id: a.anzeigeId,
            name: a.name,
            wert: Math.round((teilen(a.ausgaben, a.leadsQuiz) ?? 0) * 100) / 100,
          }))}
        />
        <KennzahlProAnzeige
          titel="Umsatz pro 1 € Werbung"
          daten={anzeigen.map((a) => ({
            id: a.anzeigeId,
            name: a.name,
            wert: Math.round((teilen(a.umsatz, a.ausgaben) ?? 0) * 100) / 100,
          }))}
        />
      </div>

      <LeadsProTag
        daten={leadsProTag}
        anzeigen={anzeigen.map((a) => ({ utm: a.utmContent, id: a.anzeigeId, name: a.name }))}
      />

      <Card>
        <CardHeader>
          <CardTitle>Anzeigen im Vergleich</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Anzeige</TableHead>
                  <TableHead className="text-right">Ausgaben</TableHead>
                  <TableHead className="text-right">Leads laut Meta</TableHead>
                  <TableHead className="text-right">Leads im Quiz</TableHead>
                  <TableHead className="text-right">Kosten pro Lead</TableHead>
                  <TableHead className="text-right">Termine</TableHead>
                  <TableHead className="text-right">Gespräche</TableHead>
                  <TableHead className="text-right">Käufe</TableHead>
                  <TableHead className="text-right">Umsatz</TableHead>
                  <TableHead className="text-right">Kosten pro Kauf</TableHead>
                  <TableHead className="text-right">Umsatz pro 1 €</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="tabular-nums">
                {anzeigen.map((a) => (
                  <TableRow key={a.anzeigeId}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {a.anzeigeId} {a.name}
                    </TableCell>
                    <TableCell className="text-right">{euro(a.ausgaben, true)}</TableCell>
                    <TableCell className="text-right">{a.leadsMeta}</TableCell>
                    <TableCell className="text-right">{a.leadsQuiz}</TableCell>
                    <TableCell className="text-right">
                      {oderStrich(teilen(a.ausgaben, a.leadsQuiz), (n) => euro(n))}
                    </TableCell>
                    <TableCell className="text-right">{a.termine}</TableCell>
                    <TableCell className="text-right">{a.gespraeche}</TableCell>
                    <TableCell className="text-right">{a.kaeufe}</TableCell>
                    <TableCell className="text-right">{euro(a.umsatz, true)}</TableCell>
                    <TableCell className="text-right">
                      {oderStrich(teilen(a.ausgaben, a.kaeufe), (n) => euro(n, true))}
                    </TableCell>
                    <TableCell className="text-right">
                      {oderStrich(teilen(a.umsatz, a.ausgaben), (n) => euro(n))}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="text-muted-foreground">
                  <TableCell className="whitespace-nowrap">Ohne Anzeige</TableCell>
                  <TableCell className="text-right">–</TableCell>
                  <TableCell className="text-right">–</TableCell>
                  <TableCell className="text-right">{ohneAnzeige.leadsQuiz}</TableCell>
                  <TableCell className="text-right">–</TableCell>
                  <TableCell className="text-right">{ohneAnzeige.termine}</TableCell>
                  <TableCell className="text-right">{ohneAnzeige.gespraeche}</TableCell>
                  <TableCell className="text-right">{ohneAnzeige.kaeufe}</TableCell>
                  <TableCell className="text-right">{euro(ohneAnzeige.umsatz, true)}</TableCell>
                  <TableCell className="text-right">–</TableCell>
                  <TableCell className="text-right">–</TableCell>
                </TableRow>
              </TableBody>
              <TableFooter className="tabular-nums">
                <TableRow>
                  <TableCell>Summe</TableCell>
                  <TableCell className="text-right">{euro(ausgaben, true)}</TableCell>
                  <TableCell className="text-right">{leadsMeta}</TableCell>
                  <TableCell className="text-right">{leadsQuiz + ohneAnzeige.leadsQuiz}</TableCell>
                  <TableCell className="text-right">
                    {oderStrich(teilen(ausgaben, leadsQuiz), (n) => euro(n))}
                  </TableCell>
                  <TableCell className="text-right">{termine}</TableCell>
                  <TableCell className="text-right">{gespraeche}</TableCell>
                  <TableCell className="text-right">{kaeufe}</TableCell>
                  <TableCell className="text-right">{euro(umsatz, true)}</TableCell>
                  <TableCell className="text-right">
                    {oderStrich(teilen(ausgaben, kaeufeAusAnzeigen), (n) => euro(n, true))}
                  </TableCell>
                  <TableCell className="text-right">
                    {oderStrich(teilen(summe((a) => a.umsatz), ausgaben), (n) => euro(n))}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
          <p className="text-sm text-muted-foreground">
            Jede Person zählt für die Anzeige, über die sie das erste Mal ins Quiz kam. Termine und
            Gespräche zählen Personen, nicht Buchungen. Bei {kaeufe} Käufen ist die Richtung klar,
            die genauen Werte noch nicht.
          </p>
        </CardContent>
      </Card>
    </>
  )
}

function Ladezustand() {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="h-80 rounded-xl" />
    </>
  )
}

export default function AnzeigenSeite() {
  return (
    <>
      <SiteHeader titel="Anzeigen" />
      <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 lg:p-6">
        <Suspense fallback={<Ladezustand />}>
          <Auswertung />
        </Suspense>
      </div>
    </>
  )
}
