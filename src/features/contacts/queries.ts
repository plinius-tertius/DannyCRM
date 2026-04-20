import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/services/supabase"
import type { Contact, TablesInsert, TablesUpdate } from "@/types/database"

export type ContactWithOwner = Contact & {
  owner: { full_name: string } | null
  deals_count: number
}

const CONTACTS_KEY = ["contacts"] as const

export function useContacts() {
  return useQuery({
    queryKey: CONTACTS_KEY,
    queryFn: async (): Promise<ContactWithOwner[]> => {
      const { data, error } = await supabase
        .from("contacts")
        .select("*, owner:profiles!contacts_owner_id_fkey(full_name), deals(id)")
        .order("updated_at", { ascending: false })
      if (error) throw error
      return (data ?? []).map((row) => {
        const { deals, ...rest } = row as Contact & {
          owner: { full_name: string } | null
          deals: { id: string }[] | null
        }
        return {
          ...rest,
          deals_count: deals?.length ?? 0,
        }
      })
    },
  })
}

export function useContact(id: string | undefined) {
  return useQuery({
    queryKey: ["contact", id],
    enabled: !!id,
    queryFn: async (): Promise<ContactWithOwner | null> => {
      if (!id) return null
      const { data, error } = await supabase
        .from("contacts")
        .select("*, owner:profiles!contacts_owner_id_fkey(full_name), deals(id)")
        .eq("id", id)
        .maybeSingle()
      if (error) throw error
      if (!data) return null
      const { deals, ...rest } = data as Contact & {
        owner: { full_name: string } | null
        deals: { id: string }[] | null
      }
      return { ...rest, deals_count: deals?.length ?? 0 }
    },
  })
}

export function useCreateContact() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: TablesInsert<"contacts">) => {
      const { data, error } = await supabase
        .from("contacts")
        .insert(input)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CONTACTS_KEY })
    },
  })
}

export function useUpdateContact() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string } & TablesUpdate<"contacts">) => {
      const { data, error } = await supabase
        .from("contacts")
        .update(patch)
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: CONTACTS_KEY })
      qc.invalidateQueries({ queryKey: ["contact", vars.id] })
    },
  })
}

export function useDeleteContact() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contacts").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CONTACTS_KEY })
    },
  })
}
