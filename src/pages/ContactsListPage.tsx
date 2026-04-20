import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Plus, Search } from "lucide-react"

import { useContacts, type ContactWithOwner } from "@/features/contacts/queries"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card } from "@/components/ui/card"
import { useIsManager } from "@/services/auth"
import { formatDate } from "@/lib/format"

type SortKey = "name" | "created" | "updated"

export function ContactsListPage() {
  const { data, isLoading, error } = useContacts()
  const isManager = useIsManager()
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState<SortKey>("updated")

  const filtered = useMemo(() => {
    let rows: ContactWithOwner[] = data ?? []
    if (search.trim()) {
      const q = search.toLowerCase().trim()
      rows = rows.filter(
        (c) =>
          c.full_name.toLowerCase().includes(q) ||
          (c.email ?? "").toLowerCase().includes(q) ||
          (c.company ?? "").toLowerCase().includes(q)
      )
    }
    rows = [...rows].sort((a, b) => {
      if (sort === "name") return a.full_name.localeCompare(b.full_name)
      if (sort === "created")
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    })
    return rows
  }, [data, search, sort])

  return (
    <div>
      <PageHeader
        title="Contacts"
        description={isManager ? "All contacts across the team" : "Your contacts"}
        actions={
          <Button asChild>
            <Link to="/contacts/new">
              <Plus className="mr-2 h-4 w-4" /> New contact
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
          <SelectTrigger className="sm:w-48">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="updated">Recently updated</SelectItem>
            <SelectItem value="created">Recently created</SelectItem>
            <SelectItem value="name">Name (A-Z)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        {isLoading && <div className="p-6 text-sm text-muted-foreground">Loading...</div>}
        {error && (
          <div className="p-6 text-sm text-destructive">
            Failed to load contacts: {(error as Error).message}
          </div>
        )}
        {!isLoading && !error && filtered.length === 0 && (
          <div className="p-6 text-center">
            <p className="text-sm text-muted-foreground">
              {search ? "No contacts match your search." : "No contacts yet."}
            </p>
            {!search && (
              <Button asChild className="mt-4">
                <Link to="/contacts/new">
                  <Plus className="mr-2 h-4 w-4" /> Create your first contact
                </Link>
              </Button>
            )}
          </div>
        )}
        {!isLoading && !error && filtered.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Company</TableHead>
                <TableHead className="hidden md:table-cell">Email</TableHead>
                <TableHead className="hidden lg:table-cell">Deals</TableHead>
                {isManager && <TableHead className="hidden lg:table-cell">Owner</TableHead>}
                <TableHead className="hidden sm:table-cell">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id} className="cursor-pointer">
                  <TableCell>
                    <Link to={`/contacts/${c.id}`} className="font-medium hover:underline">
                      {c.full_name}
                    </Link>
                    {c.job_title && (
                      <div className="text-xs text-muted-foreground">{c.job_title}</div>
                    )}
                  </TableCell>
                  <TableCell>{c.company || "—"}</TableCell>
                  <TableCell className="hidden md:table-cell">{c.email || "—"}</TableCell>
                  <TableCell className="hidden lg:table-cell">{c.deals_count}</TableCell>
                  {isManager && (
                    <TableCell className="hidden lg:table-cell">
                      {c.owner?.full_name || "—"}
                    </TableCell>
                  )}
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {formatDate(c.updated_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}
