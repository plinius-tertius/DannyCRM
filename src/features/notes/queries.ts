import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/services/supabase"
import type { Note, TablesInsert, TablesUpdate } from "@/types/database"

export type NoteWithAuthor = Note & {
  author: { full_name: string } | null
}

export function useNotes(parent: { contact_id?: string; deal_id?: string }) {
  const key = parent.contact_id
    ? ["notes", "contact", parent.contact_id]
    : ["notes", "deal", parent.deal_id]
  return useQuery({
    queryKey: key,
    enabled: !!(parent.contact_id || parent.deal_id),
    queryFn: async (): Promise<NoteWithAuthor[]> => {
      const q = supabase
        .from("notes")
        .select("*, author:profiles!notes_author_id_fkey(full_name)")
        .order("created_at", { ascending: false })
      const filtered = parent.contact_id
        ? q.eq("contact_id", parent.contact_id)
        : q.eq("deal_id", parent.deal_id!)
      const { data, error } = await filtered
      if (error) throw error
      return (data ?? []) as NoteWithAuthor[]
    },
  })
}

export function useCreateNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: TablesInsert<"notes">) => {
      const { data, error } = await supabase.from("notes").insert(input).select().single()
      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      if (data.contact_id) qc.invalidateQueries({ queryKey: ["notes", "contact", data.contact_id] })
      if (data.deal_id) qc.invalidateQueries({ queryKey: ["notes", "deal", data.deal_id] })
    },
  })
}

export function useUpdateNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string } & TablesUpdate<"notes">) => {
      const { data, error } = await supabase
        .from("notes")
        .update(patch)
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      if (data.contact_id) qc.invalidateQueries({ queryKey: ["notes", "contact", data.contact_id] })
      if (data.deal_id) qc.invalidateQueries({ queryKey: ["notes", "deal", data.deal_id] })
    },
  })
}

export function useDeleteNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id }: { id: string; contact_id?: string | null; deal_id?: string | null }) => {
      const { error } = await supabase.from("notes").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      if (vars.contact_id) qc.invalidateQueries({ queryKey: ["notes", "contact", vars.contact_id] })
      if (vars.deal_id) qc.invalidateQueries({ queryKey: ["notes", "deal", vars.deal_id] })
    },
  })
}
