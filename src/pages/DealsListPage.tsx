import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { LayoutGrid, List, Plus, Search } from "lucide-react"

import { useDeals, type DealWithRelations } from "@/features/deals/queries"
import { useIsManager } from "@/services/auth"
import { DealKanban } from "@/features/deals/DealKanban"
import { StageBadge } from "@/components/StageBadge"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCurrency, formatDate } from "@/lib/format"
import { DEAL_STAGES, STAGE_LABELS, type DealStage } from "@/types/database"
import { cn } from "@/lib/utils"

type ViewMode = "list" | "kanban"
type StageFilter = "active" | "all" | DealStage

export function DealsListPage() {
  const { data, isLoading, error } = useDeals()
  const isManager = useIsManager()
  const [view, setView] = useState<ViewMode>("kanban")
  const [search, setSearch] = useState("")
  const [stageFilter, setStageFilter] = useState<StageFilter>("active")

  const filtered = useMemo(() => {
    let rows: DealWithRelations[] = data ?? []
    if (stageFilter === "active") {
      rows = rows.filter((d) => d.stage === "new" || d.stage === "qualified")
    } else if (stageFilter !== "all") {
      rows = rows.filter((d) => d.stage === stageFilter)
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          (d.contact?.full_name ?? "").toLowerCase().includes(q) ||
          (d.contact?.company ?? "").toLowerCase().includes(q)
      )
    }
    return rows
  }, [data, search, stageFilter])

  return (
    <div>
      <PageHeader
        title="Deals"
        description={isManager ? "All deals across the team" : "Your pipeline"}
        actions={
          <Button asChild>
            <Link to="/deals/new">
              <Plus className="mr-2 h-4 w-4" /> New deal
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search deals or contacts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={stageFilter} onValueChange={(v) => setStageFilter(v as StageFilter)}>
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active (new + qualified)</SelectItem>
            <SelectItem value="all">All stages</SelectItem>
            {DEAL_STAGES.map((s) => (
              <SelectItem key={s} value={s}>
                {STAGE_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex rounded-md border">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView("kanban")}
            className={cn("rounded-r-none", view === "kanban" && "bg-accent")}
          >
            <LayoutGrid className="mr-2 h-4 w-4" /> Kanban
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView("list")}
            className={cn("rounded-l-none", view === "list" && "bg-accent")}
          >
            <List className="mr-2 h-4 w-4" /> List
          </Button>
        </div>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading deals...</p>}
      {error && (
        <Card>
          <div className="p-6 text-sm text-destructive">{(error as Error).message}</div>
        </Card>
      )}

      {!isLoading && !error && view === "kanban" && (
        <DealKanban deals={filtered} />
      )}

      {!isLoading && !error && view === "list" && (
        <Card>
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No deals match your filters.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Deal</TableHead>
                  <TableHead className="hidden md:table-cell">Contact</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead className="hidden sm:table-cell">Amount</TableHead>
                  <TableHead className="hidden lg:table-cell">Close</TableHead>
                  {isManager && <TableHead className="hidden lg:table-cell">Owner</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <Link to={`/deals/${d.id}`} className="font-medium hover:underline">
                        {d.name}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {d.contact ? (
                        <Link
                          to={`/contacts/${d.contact.id}`}
                          className="text-sm hover:underline"
                        >
                          {d.contact.full_name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <StageBadge stage={d.stage} />
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {formatCurrency(d.amount)}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {formatDate(d.expected_close_date)}
                    </TableCell>
                    {isManager && (
                      <TableCell className="hidden lg:table-cell text-muted-foreground">
                        {d.owner?.full_name ?? "—"}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}
    </div>
  )
}
