'use client'

import { useEffect, useMemo, useState } from 'react'
import { Mail, MapPin, Search } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { fetchJSON, fmtEGP, fmtDate } from '@/lib/api'
import type { ClientDTO } from '@/lib/types'

export function ClientsTab() {
  const [clients, setClients] = useState<ClientDTO[] | null>(null)
  const [query, setQuery] = useState('')
  const { toast } = useToast()

  useEffect(() => {
    fetchJSON<ClientDTO[]>('/api/clients')
      .then(setClients)
      .catch(() => toast({ title: 'Failed to load clients', variant: 'destructive' }))
  }, [toast])

  const filtered = useMemo(() => {
    if (!clients) return []
    const q = query.trim().toLowerCase()
    return clients.filter(
      (c) => q === '' || c.name.toLowerCase().includes(q) || c.phone.includes(q) || (c.email ?? '').toLowerCase().includes(q)
    )
  }, [clients, query])

  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold">Client base</h3>
            <p className="text-sm text-muted-foreground">
              {clients ? `${clients.length} client${clients.length === 1 ? '' : 's'} — created automatically from orders` : 'Loading...'}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search name, phone, email..." value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
          </div>
        </div>

        {!clients ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No clients yet — they are added automatically with their first order.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead className="hidden md:table-cell">Contact</TableHead>
                  <TableHead className="text-center">Orders</TableHead>
                  <TableHead className="text-right">Lifetime value</TableHead>
                  <TableHead className="hidden sm:table-cell">Last order</TableHead>
                  <TableHead className="hidden lg:table-cell">Since</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                          {c.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{c.name}</p>
                          <p className="text-xs text-muted-foreground">{c.phone}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="space-y-0.5 text-xs text-muted-foreground">
                        {c.email ? <p className="flex items-center gap-1"><Mail className="h-3 w-3" /> {c.email}</p> : <p>—</p>}
                        {c.address ? <p className="flex items-center gap-1"><MapPin className="h-3 w-3" /> <span className="max-w-48 truncate">{c.address}</span></p> : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="font-semibold">{c.orderCount}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="text-sm font-bold text-emerald-700">{fmtEGP(c.totalSpent)}</span>
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                      {c.lastOrderAt ? fmtDate(c.lastOrderAt) : '—'}
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                      {fmtDate(c.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
