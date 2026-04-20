import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeft } from "lucide-react"

import { useAuth } from "@/services/auth"
import { useCreateDeal } from "@/features/deals/queries"
import { DealForm, type DealFormValues } from "@/features/deals/DealForm"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"

export function DealNewPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const lockedContactId = params.get("contact") ?? undefined
  const create = useCreateDeal()
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (values: DealFormValues) => {
    if (!user) return
    setError(null)
    try {
      const created = await create.mutateAsync({
        name: values.name,
        contact_id: values.contact_id,
        amount: values.amount ?? null,
        stage: values.stage,
        expected_close_date: values.expected_close_date,
        owner_id: user.id,
      })
      navigate(`/deals/${created.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create deal")
    }
  }

  const backHref = lockedContactId ? `/contacts/${lockedContactId}` : "/deals"

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-2">
        <Link to={backHref}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Link>
      </Button>
      <PageHeader title="New deal" />
      <Card>
        <CardContent className="pt-6">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <DealForm
            lockedContactId={lockedContactId}
            onSubmit={onSubmit}
            submitting={create.isPending}
            submitLabel="Create deal"
            onCancel={() => navigate(backHref)}
          />
        </CardContent>
      </Card>
    </div>
  )
}
