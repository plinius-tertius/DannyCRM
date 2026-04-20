import { useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Briefcase, Mail, Pencil, Phone, Plus, Trash2 } from "lucide-react"

import { useContact, useDeleteContact } from "@/features/contacts/queries"
import { useDeals } from "@/features/deals/queries"
import { useAuth } from "@/services/auth"
import { NotesTimeline } from "@/features/notes/NotesTimeline"
import { StageBadge } from "@/components/StageBadge"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatCurrency, formatDate } from "@/lib/format"

export function ContactDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: contact, isLoading, error } = useContact(id)
  const { data: deals } = useDeals({ contactId: id })
  const deleteContact = useDeleteContact()
  const [showDelete, setShowDelete] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading...</div>
  if (error)
    return (
      <Alert variant="destructive">
        <AlertDescription>{(error as Error).message}</AlertDescription>
      </Alert>
    )
  if (!contact) return <Navigate to="/contacts" replace />

  const isOwner = user?.id === contact.owner_id

  const handleDelete = async () => {
    setDeleteError(null)
    try {
      await deleteContact.mutateAsync(contact.id)
      navigate("/contacts")
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to delete contact"
      setDeleteError(msg)
    }
  }

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-2">
        <Link to="/contacts">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to contacts
        </Link>
      </Button>

      <PageHeader
        title={contact.full_name}
        description={contact.job_title || undefined}
        actions={
          isOwner && (
            <>
              <Button asChild variant="outline">
                <Link to={`/contacts/${contact.id}/edit`}>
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
              <DetailRow icon={<Mail className="h-4 w-4" />} label="Email" value={contact.email} />
              <DetailRow icon={<Phone className="h-4 w-4" />} label="Phone" value={contact.phone} />
              <DetailRow
                icon={<Briefcase className="h-4 w-4" />}
                label="Company"
                value={contact.company}
              />
              <DetailRow label="Owner" value={contact.owner?.full_name ?? "—"} />
              <DetailRow label="Created" value={formatDate(contact.created_at)} />
              <DetailRow label="Updated" value={formatDate(contact.updated_at)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Deals ({deals?.length ?? 0})</CardTitle>
              <Button asChild size="sm" variant="outline">
                <Link to={`/deals/new?contact=${contact.id}`}>
                  <Plus className="mr-2 h-4 w-4" /> New deal
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {deals && deals.length === 0 && (
                <p className="text-sm text-muted-foreground">No deals linked yet.</p>
              )}
              {deals && deals.length > 0 && (
                <div className="space-y-2">
                  {deals.map((d) => (
                    <Link
                      key={d.id}
                      to={`/deals/${d.id}`}
                      className="flex items-center justify-between rounded-md border p-3 hover:bg-accent/50"
                    >
                      <div>
                        <p className="text-sm font-medium">{d.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(d.amount)}
                          {d.expected_close_date
                            ? ` · close ${formatDate(d.expected_close_date)}`
                            : ""}
                        </p>
                      </div>
                      <StageBadge stage={d.stage} />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Notes</h2>
          <NotesTimeline parent={{ contact_id: contact.id }} />
        </div>
      </div>

      <Dialog open={showDelete} onOpenChange={setShowDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete contact?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. {deals && deals.length > 0 && (
                <>
                  <br />
                  This contact has <strong>{deals.length}</strong> linked deal(s); the database will
                  block the delete until you reassign or delete those deals.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <Alert variant="destructive">
              <AlertDescription>{deleteError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteContact.isPending}
            >
              {deleteContact.isPending ? "Deleting..." : "Delete contact"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode
  label: string
  value: string | null | undefined
}) {
  return (
    <div className="flex items-start gap-2">
      {icon && <span className="mt-0.5 text-muted-foreground">{icon}</span>}
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p>{value || "—"}</p>
      </div>
    </div>
  )
}
