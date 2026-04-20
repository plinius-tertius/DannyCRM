import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"

import { useAuth } from "@/services/auth"
import { useCreateContact } from "@/features/contacts/queries"
import { ContactForm, type ContactFormValues } from "@/features/contacts/ContactForm"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"

export function ContactNewPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const create = useCreateContact()
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (values: ContactFormValues) => {
    if (!user) return
    setError(null)
    try {
      const created = await create.mutateAsync({
        full_name: values.full_name,
        email: values.email || null,
        phone: values.phone || null,
        company: values.company || null,
        job_title: values.job_title || null,
        owner_id: user.id,
      })
      navigate(`/contacts/${created.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create contact")
    }
  }

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-2">
        <Link to="/contacts">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to contacts
        </Link>
      </Button>
      <PageHeader title="New contact" />
      <Card>
        <CardContent className="pt-6">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <ContactForm
            onSubmit={onSubmit}
            submitting={create.isPending}
            submitLabel="Create contact"
            onCancel={() => navigate("/contacts")}
          />
        </CardContent>
      </Card>
    </div>
  )
}
