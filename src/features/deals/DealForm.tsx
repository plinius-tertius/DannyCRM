import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useContacts } from "@/features/contacts/queries"
import { DEAL_STAGES, STAGE_LABELS, type Deal } from "@/types/database"

const schema = z.object({
  name: z.string().min(1, "Required"),
  contact_id: z.string().uuid("Pick a contact"),
  amount: z.string().optional(),
  stage: z.enum(["new", "qualified", "won", "lost"]),
  expected_close_date: z.string().optional(),
})

export type DealFormValues = {
  name: string
  contact_id: string
  amount: number | null
  stage: "new" | "qualified" | "won" | "lost"
  expected_close_date: string | null
}

type RawValues = z.infer<typeof schema>

function parseRaw(raw: RawValues): DealFormValues {
  const amt = raw.amount?.trim()
  return {
    name: raw.name,
    contact_id: raw.contact_id,
    amount: amt ? Number(amt) : null,
    stage: raw.stage,
    expected_close_date: raw.expected_close_date?.trim() || null,
  }
}

export function DealForm({
  defaultValues,
  lockedContactId,
  onSubmit,
  onCancel,
  submitting,
  submitLabel = "Save",
}: {
  defaultValues?: Partial<Deal>
  lockedContactId?: string
  onSubmit: (values: DealFormValues) => void | Promise<void>
  onCancel?: () => void
  submitting?: boolean
  submitLabel?: string
}) {
  const { data: contacts } = useContacts()
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RawValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      contact_id: lockedContactId ?? defaultValues?.contact_id ?? "",
      amount: defaultValues?.amount != null ? String(defaultValues.amount) : "",
      stage: defaultValues?.stage ?? "new",
      expected_close_date: defaultValues?.expected_close_date ?? "",
    },
  })

  return (
    <form onSubmit={handleSubmit((v) => onSubmit(parseRaw(v)))} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Deal name *</Label>
        <Input id="name" {...register("name")} />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact_id">Contact *</Label>
        <Controller
          name="contact_id"
          control={control}
          render={({ field }) => (
            <Select
              value={field.value || undefined}
              onValueChange={field.onChange}
              disabled={!!lockedContactId}
            >
              <SelectTrigger id="contact_id">
                <SelectValue placeholder="Pick a contact..." />
              </SelectTrigger>
              <SelectContent>
                {(contacts ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.full_name}
                    {c.company ? ` — ${c.company}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.contact_id && (
          <p className="text-xs text-destructive">{errors.contact_id.message}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount</Label>
          <Input
            id="amount"
            type="number"
            step="0.01"
            min="0"
            {...register("amount")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expected_close_date">Expected close</Label>
          <Input id="expected_close_date" type="date" {...register("expected_close_date")} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="stage">Stage</Label>
        <Controller
          name="stage"
          control={control}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="stage">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEAL_STAGES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {STAGE_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  )
}
