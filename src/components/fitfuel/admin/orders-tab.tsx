'use client'

import { useEffect, useMemo, useState } from 'react'
import { Eye, Search, Trash2, Banknote, CreditCard, Repeat } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { fetchJSON, fmtEGP, fmtDateTime } from '@/lib/api'
import { STATUS_OPTIONS, type OrderDTO } from '@/lib/types'

export function OrdersTab({ onChanged }: { onChanged: () => void }) {
  const [orders, setOrders] = useState<OrderDTO[] | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [sourceFilter, setSourceFilter] = useState<string>('all')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [detail, setDetail] = useState<OrderDTO | null>(null)
  const { toast } = useToast()

  const load = async () => {
    try {
      setOrders(await fetchJSON<OrderDTO[]>('/api/orders'))
    } catch {
      toast({ title: 'Failed to load orders', variant: 'destructive' })
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    if (!orders) return []
    const q = query.trim().toLowerCase()
    return orders.filter(
      (o) =>
        (statusFilter === 'all' || o.status === statusFilter) &&
        (sourceFilter === 'all' || (sourceFilter === 'sub' ? !!o.subscriptionId : !o.subscriptionId)) &&
        (q === '' ||
          o.orderNumber.toLowerCase().includes(q) ||
          o.client.name.toLowerCase().includes(q) ||
          o.client.phone.includes(q))
    )
  }, [orders, query, statusFilter, sourceFilter])

  const updateOrder = async (id: string, patch: Record<string, unknown>, msg: string) => {
    setBusyId(id)
    try {
      const updated = await fetchJSON<OrderDTO>(`/api/orders/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
      setOrders((prev) => prev?.map((o) => (o.id === id ? updated : o)) ?? null)
      if (detail?.id === id) setDetail(updated)
      toast({ title: msg })
      onChanged()
    } catch (e) {
      toast({ title: 'Update failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setBusyId(null)
    }
  }

  const deleteOrder = async (o: OrderDTO) => {
    setBusyId(o.id)
    try {
      await fetchJSON(`/api/orders/${o.id}`, { method: 'DELETE' })
      setOrders((prev) => prev?.filter((x) => x.id !== o.id) ?? null)
      toast({ title: `Order ${o.orderNumber} deleted` })
      onChanged()
    } catch (e) {
      toast({ title: 'Delete failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search order #, name, phone..." value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
            </div>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="w-32 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All orders</SelectItem>
                <SelectItem value="store">Store</SelectItem>
                <SelectItem value="sub">Deliveries</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="hidden w-44 shrink-0 sm:flex">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {!orders ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">No orders found.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead className="hidden md:table-cell">Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="hidden sm:table-cell">Payment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((o) => {
                  const st = STATUS_OPTIONS.find((s) => s.value === o.status)
                  const itemCount = o.items.reduce((s, i) => s + i.quantity, 0)
                  return (
                    <TableRow key={o.id} className={busyId === o.id ? 'opacity-50' : ''}>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold">{o.orderNumber}</p>
                        <p className="text-xs text-muted-foreground">{fmtDateTime(o.createdAt)}</p>
                        {o.subscriptionId && (
                          <Badge variant="outline" className="mt-0.5 gap-1 border-teal-200 bg-teal-50 text-[10px] text-teal-700">
                            <Repeat className="h-2.5 w-2.5" /> Subscription
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm font-medium">{o.client.name}</p>
                        <p className="text-xs text-muted-foreground">{o.client.phone}</p>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <p className="text-sm">{itemCount} items</p>
                        <p className="text-xs text-muted-foreground">{o.totalCalories.toLocaleString()} kcal</p>
                      </TableCell>
                      <TableCell className="text-right">
                        <p className="text-sm font-bold">{o.subscriptionId ? 'Plan' : fmtEGP(o.total)}</p>
                        <p className="text-xs text-muted-foreground">
                          {o.subscriptionId ? `${fmtEGP(o.subtotal)} covered` : `${fmtEGP(o.subtotal)} + ${fmtEGP(o.deliveryFee)} dlv.`}
                        </p>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {o.subscriptionId ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                            <Repeat className="h-3 w-3" /> Subscription
                          </span>
                        ) : (
                          <button
                            onClick={() => updateOrder(o.id, { paymentStatus: o.paymentStatus === 'paid' ? 'unpaid' : 'paid' }, `Payment marked ${o.paymentStatus === 'paid' ? 'unpaid' : 'paid'}`)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                              o.paymentStatus === 'paid'
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'border-gray-200 bg-gray-50 text-gray-500 hover:bg-gray-100'
                            }`}
                            title="Toggle payment status"
                          >
                            {o.paymentMethod === 'card' ? <CreditCard className="h-3 w-3" /> : <Banknote className="h-3 w-3" />}
                            {o.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                          </button>
                        )}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={o.status}
                          onValueChange={(v) => updateOrder(o.id, { status: v }, `Status → ${STATUS_OPTIONS.find((s) => s.value === v)?.label}`)}
                        >
                          <SelectTrigger className="h-8 w-[150px] text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((s) => (
                              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDetail(o)} aria-label="View order details">
                            <Eye className="h-4 w-4" />
                          </Button>
                          {(o.status === 'pending' || o.status === 'cancelled') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-red-500 hover:text-red-600"
                              onClick={() => deleteOrder(o)}
                              aria-label="Delete order"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* ---------- Details dialog ---------- */}
      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="sm:max-w-lg">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between gap-2">
                  <span className="font-mono">{detail.orderNumber}</span>
                  <Badge className={STATUS_OPTIONS.find((s) => s.value === detail.status)?.color} variant="outline">
                    {STATUS_OPTIONS.find((s) => s.value === detail.status)?.label}
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  {fmtDateTime(detail.createdAt)} · {detail.client.name} · {detail.client.phone}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="rounded-lg border">
                  {detail.items.map((i) => (
                    <div key={i.id} className="flex items-center gap-3 border-b p-3 last:border-b-0">
                      <span className="text-xl">{i.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{i.productName}</p>
                        <p className="text-xs text-muted-foreground">{i.calories} kcal · {fmtEGP(i.unitPrice)} each</p>
                      </div>
                      <span className="text-xs text-muted-foreground">×{i.quantity}</span>
                      <span className="text-sm font-semibold">{fmtEGP(i.lineTotal)}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1 rounded-lg bg-gray-50 p-3 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{fmtEGP(detail.subtotal)}</span></div>
                  {detail.discount > 0 && (
                    <div className="flex justify-between text-teal-700"><span>Subscription discount</span><span>−{fmtEGP(detail.discount)}</span></div>
                  )}
                  <div className="flex justify-between"><span className="text-muted-foreground">Delivery fee</span><span>{fmtEGP(detail.deliveryFee)}</span></div>
                  <div className="flex justify-between font-bold"><span>Total</span><span className="text-emerald-700">{fmtEGP(detail.total)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Total calories</span><span>{detail.totalCalories.toLocaleString()} kcal</span></div>
                </div>
                {(detail.client.address || detail.notes) && (
                  <div className="rounded-lg border p-3 text-sm">
                    {detail.client.address && <p><span className="font-medium">Address:</span> {detail.client.address}</p>}
                    {detail.notes && <p className="mt-1"><span className="font-medium">Notes:</span> {detail.notes}</p>}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  )
}
