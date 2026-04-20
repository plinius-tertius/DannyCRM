import { useState } from "react"
import { Pencil, Trash2 } from "lucide-react"

import { useAuth } from "@/services/auth"
import {
  useNotes,
  useCreateNote,
  useUpdateNote,
  useDeleteNote,
  type NoteWithAuthor,
} from "@/features/notes/queries"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { formatRelative } from "@/lib/format"

export function NotesTimeline({
  parent,
}: {
  parent: { contact_id?: string; deal_id?: string }
}) {
  const { user } = useAuth()
  const { data: notes, isLoading, error } = useNotes(parent)
  const createNote = useCreateNote()
  const [body, setBody] = useState("")
  const [submitError, setSubmitError] = useState<string | null>(null)

  const handleAdd = async () => {
    if (!user || !body.trim()) return
    setSubmitError(null)
    try {
      await createNote.mutateAsync({
        body: body.trim(),
        author_id: user.id,
        contact_id: parent.contact_id ?? null,
        deal_id: parent.deal_id ?? null,
      })
      setBody("")
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Failed to add note")
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 pt-6">
          <Textarea
            placeholder="Add a note..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
          />
          {submitError && (
            <Alert variant="destructive">
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}
          <div className="flex justify-end">
            <Button onClick={handleAdd} disabled={!body.trim() || createNote.isPending}>
              {createNote.isPending ? "Adding..." : "Add note"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoading && <p className="text-sm text-muted-foreground">Loading notes...</p>}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{(error as Error).message}</AlertDescription>
        </Alert>
      )}
      {notes && notes.length === 0 && (
        <p className="text-sm text-muted-foreground">No notes yet.</p>
      )}
      {notes?.map((note) => (
        <NoteItem key={note.id} note={note} parent={parent} />
      ))}
    </div>
  )
}

function NoteItem({
  note,
  parent,
}: {
  note: NoteWithAuthor
  parent: { contact_id?: string; deal_id?: string }
}) {
  const { user } = useAuth()
  const updateNote = useUpdateNote()
  const deleteNote = useDeleteNote()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(note.body)
  const isAuthor = user?.id === note.author_id

  const handleSave = async () => {
    if (!draft.trim()) return
    await updateNote.mutateAsync({ id: note.id, body: draft.trim() })
    setEditing(false)
  }

  const handleDelete = async () => {
    if (!confirm("Delete this note?")) return
    await deleteNote.mutateAsync({
      id: note.id,
      contact_id: parent.contact_id,
      deal_id: parent.deal_id,
    })
  }

  return (
    <Card>
      <CardContent className="space-y-2 pt-6">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            <span className="font-medium text-foreground">
              {note.author?.full_name || "Unknown"}
            </span>{" "}
            · {formatRelative(note.created_at)}
            {note.updated_at !== note.created_at && " (edited)"}
          </span>
          {isAuthor && !editing && (
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={() => setEditing(true)}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleDelete}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
        {editing ? (
          <div className="space-y-2">
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} />
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDraft(note.body)
                  setEditing(false)
                }}
              >
                Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={updateNote.isPending}>
                Save
              </Button>
            </div>
          </div>
        ) : (
          <p className="whitespace-pre-wrap text-sm">{note.body}</p>
        )}
      </CardContent>
    </Card>
  )
}
