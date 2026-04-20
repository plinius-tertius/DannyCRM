import { useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft } from "lucide-react"

import { useAuth } from "@/services/auth"
import { useDeal, useUpdateDeal } from "@/features/deals/queries"
import { DealForm, type DealFormValues } from "@/features/deals/DealForm"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"

export function DealEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: deal, isLoading } = useDeal(id)
  const update = useUpdateDeal()
  const [error, setError] = useState<string | null>(null)

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading...</div>
  if (!deal) return <Navigate to="/deals" replace />
  if (user?.id !== deal.owner_id) return <Navigate to={`/deals/${deal.id}`} replace />

  const onSubmit = async (values: DealFormValues) => {
    setError(null)
    try {
      await update.mutateAsync({
        id: deal.id,
        name: values.name,
        contact_id: values.contact_id,
        amount: values.amount ?? null,
        stage: values.stage,
        expected_close_date: values.expected_close_date,
      })
      navigate(`/deals/${deal.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update deal")
    }
  }

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-2">
        <Link to={`/deals/${deal.id}`}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Link>
      </Button>
      <PageHeader title={`Edit ${deal.name}`} />
      <Card>
        <CardContent className="pt-6">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <DealForm
            defaultValues={deal}
            onSubmit={onSubmit}
            submitting={update.isPending}
            submitLabel="Save changes"
            onCancel={() => navigate(`/deals/${deal.id}`)}
          />
        </CardContent>
      </Card>
    </div>
  )
}
