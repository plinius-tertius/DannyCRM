import { useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft } from "lucide-react"

import { useAuth } from "@/services/auth"
import { useContact, useUpdateContact } from "@/features/contacts/queries"
import { ContactForm, type ContactFormValues } from "@/features/contacts/ContactForm"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"

export function ContactEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: contact, isLoading } = useContact(id)
  const update = useUpdateContact()
  const [error, setError] = useState<string | null>(null)

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading...</div>
  if (!contact) return <Navigate to="/contacts" replace />
  if (user?.id !== contact.owner_id) return <Navigate to={`/contacts/${contact.id}`} replace />

  const onSubmit = async (values: ContactFormValues) => {
    setError(null)
    try {
      await update.mutateAsync({
        id: contact.id,
        full_name: values.full_name,
        email: values.email || null,
        phone: values.phone || null,
        company: values.company || null,
        job_title: values.job_title || null,
      })
      navigate(`/contacts/${contact.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update contact")
    }
  }

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-2">
        <Link to={`/contacts/${contact.id}`}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Link>
      </Button>
      <PageHeader title={`Edit ${contact.full_name}`} />
      <Card>
        <CardContent className="pt-6">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <ContactForm
            defaultValues={contact}
            onSubmit={onSubmit}
            submitting={update.isPending}
            submitLabel="Save changes"
            onCancel={() => navigate(`/contacts/${contact.id}`)}
          />
        </CardContent>
      </Card>
    </div>
  )
}
