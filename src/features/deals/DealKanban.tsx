import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  DndContext,
  PointerSensor,
  useDroppable,
  useDraggable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"

import { useUpdateDealStage, type DealWithRelations } from "@/features/deals/queries"
import { useAuth } from "@/services/auth"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { formatCurrency } from "@/lib/format"
import { DEAL_STAGES, STAGE_LABELS, type DealStage } from "@/types/database"
import { cn } from "@/lib/utils"

export function DealKanban({ deals }: { deals: DealWithRelations[] }) {
  const updateStage = useUpdateDealStage()
  const [error, setError] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const grouped = useMemo(() => {
    const map: Record<DealStage, DealWithRelations[]> = {
      new: [], qualified: [], won: [], lost: [],
    }
    for (const d of deals) map[d.stage].push(d)
    return map
  }, [deals])

  const handleDragEnd = async (event: DragEndEvent) => {
    setError(null)
    const dealId = event.active.id as string
    const target = event.over?.id as DealStage | undefined
    if (!target) return
    const deal = deals.find((d) => d.id === dealId)
    if (!deal || deal.stage === target) return
    try {
      await updateStage.mutateAsync({ id: dealId, stage: target })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update stage")
    }
  }

  return (
    <div>
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {DEAL_STAGES.map((stage) => (
            <KanbanColumn key={stage} stage={stage} deals={grouped[stage]} />
          ))}
        </div>
      </DndContext>
    </div>
  )
}

function KanbanColumn({ stage, deals }: { stage: DealStage; deals: DealWithRelations[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage })
  const total = deals.reduce((sum, d) => sum + (d.amount ?? 0), 0)
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[300px] flex-col rounded-lg border bg-muted/30 p-3 transition-colors",
        isOver && "bg-accent/50 ring-2 ring-primary"
      )}
    >
      <div className="mb-3 flex items-baseline justify-between px-1">
        <h3 className="text-sm font-semibold">{STAGE_LABELS[stage]}</h3>
        <span className="text-xs text-muted-foreground">
          {deals.length} · {formatCurrency(total)}
        </span>
      </div>
      <div className="space-y-2">
        {deals.map((deal) => (
          <DraggableDealCard key={deal.id} deal={deal} />
        ))}
        {deals.length === 0 && (
          <p className="rounded border border-dashed p-3 text-center text-xs text-muted-foreground">
            Drop here
          </p>
        )}
      </div>
    </div>
  )
}

function DraggableDealCard({ deal }: { deal: DealWithRelations }) {
  const { user } = useAuth()
  const isOwner = user?.id === deal.owner_id
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: deal.id,
    disabled: !isOwner,
  })
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={cn(
        "select-none",
        isOwner ? "cursor-grab active:cursor-grabbing" : "cursor-default opacity-70",
        isDragging && "opacity-50"
      )}
      {...attributes}
      {...listeners}
    >
      <CardContent className="p-3 text-sm">
        <Link
          to={`/deals/${deal.id}`}
          className="font-medium hover:underline"
          onClick={(e) => isDragging && e.preventDefault()}
        >
          {deal.name}
        </Link>
        <div className="mt-1 text-xs text-muted-foreground">
          {deal.contact?.full_name}
          {deal.contact?.company ? ` · ${deal.contact.company}` : ""}
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs font-medium">{formatCurrency(deal.amount)}</span>
          <span className="text-xs text-muted-foreground">
            {deal.owner?.full_name?.split(" ")[0] ?? ""}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
