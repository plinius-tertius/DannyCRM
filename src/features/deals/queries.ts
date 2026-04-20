import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/services/supabase"
import type {
  Deal,
  DealActivity,
  DealStage,
  TablesInsert,
  TablesUpdate,
} from "@/types/database"

export type DealWithRelations = Deal & {
  contact: { id: string; full_name: string; company: string | null } | null
  owner: { full_name: string } | null
}

const DEALS_KEY = ["deals"] as const

export function useDeals(filter?: { contactId?: string }) {
  return useQuery({
    queryKey: filter?.contactId ? ["deals", "contact", filter.contactId] : DEALS_KEY,
    queryFn: async (): Promise<DealWithRelations[]> => {
      let q = supabase
        .from("deals")
        .select(
          "*, contact:contacts!deals_contact_id_fkey(id, full_name, company), owner:profiles!deals_owner_id_fkey(full_name)"
        )
        .order("updated_at", { ascending: false })
      if (filter?.contactId) q = q.eq("contact_id", filter.contactId)
      const { data, error } = await q
      if (error) throw error
      return (data ?? []) as DealWithRelations[]
    },
  })
}

export function useDeal(id: string | undefined) {
  return useQuery({
    queryKey: ["deal", id],
    enabled: !!id,
    queryFn: async (): Promise<DealWithRelations | null> => {
      if (!id) return null
      const { data, error } = await supabase
        .from("deals")
        .select(
          "*, contact:contacts!deals_contact_id_fkey(id, full_name, company), owner:profiles!deals_owner_id_fkey(full_name)"
        )
        .eq("id", id)
        .maybeSingle()
      if (error) throw error
      return (data as DealWithRelations | null) ?? null
    },
  })
}

export function useCreateDeal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: TablesInsert<"deals">) => {
      const { data, error } = await supabase
        .from("deals")
        .insert(input)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: DEALS_KEY })
      qc.invalidateQueries({ queryKey: ["deals", "contact", data.contact_id] })
      qc.invalidateQueries({ queryKey: ["contacts"] })
      qc.invalidateQueries({ queryKey: ["contact", data.contact_id] })
    },
  })
}

export function useUpdateDeal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string } & TablesUpdate<"deals">) => {
      const { data, error } = await supabase
        .from("deals")
        .update(patch)
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (data, vars) => {
      qc.invalidateQueries({ queryKey: DEALS_KEY })
      qc.invalidateQueries({ queryKey: ["deal", vars.id] })
      qc.invalidateQueries({ queryKey: ["deal_activity", vars.id] })
      if (data.contact_id)
        qc.invalidateQueries({ queryKey: ["deals", "contact", data.contact_id] })
    },
  })
}

export function useDeleteDeal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id }: { id: string; contact_id?: string }) => {
      const { error } = await supabase.from("deals").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: DEALS_KEY })
      qc.invalidateQueries({ queryKey: ["contacts"] })
      if (vars.contact_id)
        qc.invalidateQueries({ queryKey: ["deals", "contact", vars.contact_id] })
    },
  })
}

export type DealActivityWithActor = DealActivity & {
  actor: { full_name: string } | null
}

export function useDealActivity(dealId: string | undefined) {
  return useQuery({
    queryKey: ["deal_activity", dealId],
    enabled: !!dealId,
    queryFn: async (): Promise<DealActivityWithActor[]> => {
      if (!dealId) return []
      const { data, error } = await supabase
        .from("deal_activity")
        .select("*, actor:profiles!deal_activity_actor_id_fkey(full_name)")
        .eq("deal_id", dealId)
        .order("created_at", { ascending: false })
      if (error) throw error
      return (data ?? []) as DealActivityWithActor[]
    },
  })
}

export function useUpdateDealStage() {
  const update = useUpdateDeal()
  return {
    ...update,
    mutateAsync: (input: { id: string; stage: DealStage }) =>
      update.mutateAsync({ id: input.id, stage: input.stage }),
  }
}
