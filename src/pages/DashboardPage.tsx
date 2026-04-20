import { useMemo, useState } from "react"
import { Link } from "react-router-dom"

import { useDeals } from "@/features/deals/queries"
import { useAuth } from "@/services/auth"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { formatCurrency } from "@/lib/format"
import { DEAL_STAGES, STAGE_LABELS, type DealStage } from "@/types/database"
import { cn } from "@/lib/utils"

type DateRange = "this_month" | "last_month" | "qtd" | "all"

function rangeBounds(range: DateRange): { from: Date | null; to: Date | null } {
  const now = new Date()
  const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)
  if (range === "this_month") return { from: startOfMonth(now), to: null }
  if (range === "last_month") {
    const from = startOfMonth(new Date(now.getFullYear(), now.getMonth() - 1, 1))
    const to = startOfMonth(now)
    return { from, to }
  }
  if (range === "qtd") {
    const q = Math.floor(now.getMonth() / 3)
    return { from: new Date(now.getFullYear(), q * 3, 1), to: null }
  }
  return { from: null, to: null }
}

const STAGE_BAR_COLOR: Record<DealStage, string> = {
  new: "bg-blue-500",
  qualified: "bg-yellow-500",
  won: "bg-green-500",
  lost: "bg-red-500",
}

export function DashboardPage() {
  const { profile } = useAuth()
  const isManager = profile?.role === "manager"
  const { data: deals, isLoading, error } = useDeals()

  const [range, setRange] = useState<DateRange>("this_month")
  const [repFilter, setRepFilter] = useState<string>("all")

  const reps = useMemo(() => {
    if (!deals) return []
    const map = new Map<string, string>()
    for (const d of deals) {
      if (d.owner) map.set(d.owner_id, d.owner.full_name)
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [deals])

  const bounds = rangeBounds(range)

  const filtered = useMemo(() => {
    let rows = deals ?? []
    if (!isManager && profile) rows = rows.filter((d) => d.owner_id === profile.id)
    if (repFilter !== "all") rows = rows.filter((d) => d.owner_id === repFilter)
    if (bounds.from) {
      rows = rows.filter((d) => new Date(d.stage_changed_at) >= bounds.from!)
    }
    if (bounds.to) {
      rows = rows.filter((d) => new Date(d.stage_changed_at) < bounds.to!)
    }
    return rows
  }, [deals, isManager, profile, repFilter, bounds.from, bounds.to])

  const byStage = useMemo(() => {
    const counts: Record<DealStage, number> = { new: 0, qualified: 0, won: 0, lost: 0 }
    const values: Record<DealStage, number> = { new: 0, qualified: 0, won: 0, lost: 0 }
    let unvaluedCount = 0
    for (const d of filtered) {
      counts[d.stage] += 1
      if (d.amount != null) values[d.stage] += d.amount
      else unvaluedCount += 1
    }
    return { counts, values, unvaluedCount }
  }, [filtered])

  const leaderboard = useMemo(() => {
    const map = new Map<string, { name: string; wonCount: number; wonAmount: number }>()
    for (const d of filtered) {
      if (d.stage !== "won") continue
      const entry = map.get(d.owner_id) ?? {
        name: d.owner?.full_name ?? "Unknown",
        wonCount: 0,
        wonAmount: 0,
      }
      entry.wonCount += 1
      entry.wonAmount += d.amount ?? 0
      map.set(d.owner_id, entry)
    }
    return Array.from(map.entries())
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.wonCount - a.wonCount || b.wonAmount - a.wonAmount)
  }, [filtered])

  const maxCount = Math.max(1, ...DEAL_STAGES.map((s) => byStage.counts[s]))

  return (
    <div>
      <PageHeader
        title={isManager ? "Team dashboard" : "Your dashboard"}
        description={
          isManager
            ? "Pipeline health across the team"
            : "Pipeline health for your deals"
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <Select value={range} onValueChange={(v) => setRange(v as DateRange)}>
          <SelectTrigger className="sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="this_month">This month</SelectItem>
            <SelectItem value="last_month">Last month</SelectItem>
            <SelectItem value="qtd">Quarter to date</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>
        {isManager && (
          <Select value={repFilter} onValueChange={setRepFilter}>
            <SelectTrigger className="sm:w-56">
              <SelectValue placeholder="Filter by rep" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All reps</SelectItem>
              {reps.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{(error as Error).message}</AlertDescription>
        </Alert>
      )}

      {!isLoading && !error && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Deals by stage</CardTitle>
              <CardDescription>Counts in each stage for the selected range</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {DEAL_STAGES.map((stage) => {
                  const count = byStage.counts[stage]
                  const pct = (count / maxCount) * 100
                  return (
                    <Link
                      key={stage}
                      to={`/deals?stage=${stage}`}
                      className="block group"
                    >
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="font-medium">{STAGE_LABELS[stage]}</span>
                        <span className="text-muted-foreground">{count}</span>
                      </div>
                      <div className="h-3 w-full rounded bg-muted">
                        <div
                          className={cn(
                            "h-full rounded transition-all",
                            STAGE_BAR_COLOR[stage],
                            "group-hover:opacity-80"
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </Link>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pipeline value by stage</CardTitle>
              <CardDescription>
                Summed amounts. {byStage.unvaluedCount > 0 && (
                  <>
                    <span className="font-medium text-foreground">{byStage.unvaluedCount}</span>{" "}
                    deal(s) without an amount excluded.
                  </>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <tbody>
                  {DEAL_STAGES.map((stage) => (
                    <tr key={stage} className="border-b last:border-0">
                      <td className="py-2 font-medium">{STAGE_LABELS[stage]}</td>
                      <td className="py-2 text-right">{formatCurrency(byStage.values[stage])}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 font-semibold">
                    <td className="py-2">Total</td>
                    <td className="py-2 text-right">
                      {formatCurrency(
                        DEAL_STAGES.reduce((sum, s) => sum + byStage.values[s], 0)
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>

          {isManager && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Leaderboard</CardTitle>
                <CardDescription>
                  Reps ranked by deals won. Range: {rangeLabel(range)}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {leaderboard.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No deals won in this range yet.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground">
                        <th className="pb-2 pr-4">#</th>
                        <th className="pb-2 pr-4">Rep</th>
                        <th className="pb-2 pr-4 text-right">Won deals</th>
                        <th className="pb-2 text-right">Won amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((row, i) => (
                        <tr key={row.id} className="border-b last:border-0">
                          <td className="py-2 pr-4 font-medium text-muted-foreground">
                            {i + 1}
                          </td>
                          <td className="py-2 pr-4 font-medium">{row.name}</td>
                          <td className="py-2 pr-4 text-right">{row.wonCount}</td>
                          <td className="py-2 text-right">{formatCurrency(row.wonAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

function rangeLabel(r: DateRange): string {
  switch (r) {
    case "this_month": return "this month"
    case "last_month": return "last month"
    case "qtd": return "quarter to date"
    case "all": return "all time"
  }
}
