import { useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Pencil, Trash2 } from "lucide-react"

import { useAuth } from "@/services/auth"
import {
  useDeal,
  useDealActivity,
  useDeleteDeal,
  useUpdateDealStage,
} from "@/features/deals/queries"
import { NotesTimeline } from "@/features/notes/NotesTimeline"
import { StageBadge } from "@/components/StageBadge"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatCurrency, formatDate, formatRelative } from "@/lib/format"
import { DEAL_STAGES, STAGE_LABELS, type DealStage } from "@/types/database"

export function DealDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: deal, isLoading, error } = useDeal(id)
  const { data: activity } = useDealActivity(id)
  const updateStage = useUpdateDealStage()
  const deleteDeal = useDeleteDeal()
  const [showDelete, setShowDelete] = useState(false)
  const [stageError, setStageError] = useState<string | null>(null)

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading...</div>
  if (error)
    return (
      <Alert variant="destructive">
        <AlertDescription>{(error as Error).message}</AlertDescription>
      </Alert>
    )
  if (!deal) return <Navigate to="/deals" replace />

  const isOwner = user?.id === deal.owner_id

  const handleStageChange = async (next: DealStage) => {
    setStageError(null)
    try {
      await updateStage.mutateAsync({ id: deal.id, stage: next })
    } catch (e) {
      setStageError(e instanceof Error ? e.message : "Failed to update stage")
    }
  }

  const handleDelete = async () => {
    await deleteDeal.mutateAsync({ id: deal.id, contact_id: deal.contact_id })
    navigate("/deals")
  }

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-2">
        <Link to="/deals">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to deals
        </Link>
      </Button>

      <PageHeader
        title={deal.name}
        actions={
          isOwner && (
            <>
              <Button asChild variant="outline">
                <Link to={`/deals/${deal.id}/edit`}>
                  <Pencil className="mr-2 h-4 w-4" /> Edit
                </Link>
              </Button>
              <Button variant="destructive" onClick={() => setShowDelete(true)}>
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </Button>
            </>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Contact</p>
                {deal.contact ? (
                  <Link
                    to={`/contacts/${deal.contact.id}`}
                    className="font-medium hover:underline"
                  >
                    {deal.contact.full_name}
                    {deal.contact.company && (
                      <span className="text-muted-foreground"> · {deal.contact.company}</span>
                    )}
                  </Link>
                ) : (
                  "—"
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Amount</p>
                <p>{formatCurrency(deal.amount)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Expected close</p>
                <p>{formatDate(deal.expected_close_date)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Owner</p>
                <p>{deal.owner?.full_name ?? "—"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="mb-1 text-xs text-muted-foreground">Stage</p>
                {isOwner ? (
                  <Select
                    value={deal.stage}
                    onValueChange={(v) => handleStageChange(v as DealStage)}
                    disabled={updateStage.isPending}
                  >
                    <SelectTrigger className="max-w-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DEAL_STAGES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {STAGE_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <StageBadge stage={deal.stage} />
                )}
                {stageError && (
                  <p className="mt-2 text-xs text-destructive">{stageError}</p>
                )}
              </div>
              <div className="sm:col-span-2 text-xs text-muted-foreground">
                Stage last changed {formatRelative(deal.stage_changed_at)} · Created{" "}
                {formatDate(deal.created_at)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {(!activity || activity.length === 0) && (
                <p className="text-sm text-muted-foreground">No activity yet.</p>
              )}
              {activity && activity.length > 0 && (
                <ul className="space-y-2 text-sm">
                  {activity.map((a) => (
                    <li key={a.id} className="flex items-start gap-2">
                      <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground" />
                      <div>
                        <span className="font-medium">{a.actor?.full_name ?? "Unknown"}</span>{" "}
                        <ActivityText activity={a} />
                        <span className="ml-1 text-xs text-muted-foreground">
                          · {formatRelative(a.created_at)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Notes</h2>
          <NotesTimeline parent={{ deal_id: deal.id }} />
        </div>
      </div>

      <Dialog open={showDelete} onOpenChange={setShowDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete deal?</DialogTitle>
            <DialogDescription>
              This will permanently delete the deal and its activity history. This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteDeal.isPending}
            >
              {deleteDeal.isPending ? "Deleting..." : "Delete deal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ActivityText({
  activity,
}: {
  activity: { kind: string; field_name: string | null; from_value: string | null; to_value: string | null }
}) {
  if (activity.kind === "created") {
    return <>created the deal</>
  }
  if (activity.kind === "stage_change") {
    const from = activity.from_value as DealStage | null
    const to = activity.to_value as DealStage | null
    return (
      <>
        moved stage from{" "}
        <span className="font-medium">{from ? STAGE_LABELS[from] : "—"}</span> to{" "}
        <span className="font-medium">{to ? STAGE_LABELS[to] : "—"}</span>
      </>
    )
  }
  if (activity.kind === "edit") {
    return (
      <>
        edited <span className="font-medium">{activity.field_name}</span>
        {activity.from_value && (
          <>
            {" "}
            from <span className="font-mono text-xs">{activity.from_value}</span>
          </>
        )}
        {activity.to_value && (
          <>
            {" "}
            to <span className="font-mono text-xs">{activity.to_value}</span>
          </>
        )}
      </>
    )
  }
  return <>{activity.kind}</>
}
