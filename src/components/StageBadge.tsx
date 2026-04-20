import { Badge } from "@/components/ui/badge"
import { STAGE_LABELS, type DealStage } from "@/types/database"

const STAGE_VARIANT: Record<DealStage, "info" | "warning" | "success" | "destructive"> = {
  new: "info",
  qualified: "warning",
  won: "success",
  lost: "destructive",
}

export function StageBadge({ stage }: { stage: DealStage }) {
  return <Badge variant={STAGE_VARIANT[stage]}>{STAGE_LABELS[stage]}</Badge>
}
