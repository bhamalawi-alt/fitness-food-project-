'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  CalendarPlus, ChefHat, Download, Loader2, Pause, Pencil, Play, Plus, Repeat, Trash2, UtensilsCrossed, X,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { fetchJSON, fmtDate, fmtEGP } from '@/lib/api'
import { MealPicker } from '@/components/fitfuel/meal-picker'
import type { Product, StatsDTO, SubscriptionDTO, SubscriptionPlanDTO } from '@/lib/types'

const SUB_STATUS: { value: string; label: string; color: string }[] = [
  { value: 'active', label: 'Active', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { value: 'paused', label: 'Paused', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-gray-100 text-gray-500 border-gray-200' },
]

const emptyPlanForm = {
  name: '',
  emoji: '📦',
  description: '',
  mealsPerDay: '2',
  daysPerMonth: '22',
  targetCalories: '1500',
  monthlyPrice: '',
  features: '',
}

function daysUntil(iso: string): number {
  const d = new Date(iso)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  d.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - today.getTime()) / 86400000)
}

export function SubscriptionsTab({ onChanged }: { onChanged: () => void }) {
  const [subs, setSubs] = useState<SubscriptionDTO[] | null>(null)
  const [plans, setPlans] = useState<SubscriptionPlanDTO[] | null>(null)
  const [stats, setStats] = useState<StatsDTO | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [mealsEditing, setMealsEditing] = useState<SubscriptionDTO | null>(null)
  const { toast } = useToast()

  const load = async () => {
    try {
      const [s, p, st] = await Promise.all([
        fetchJSON<SubscriptionDTO[]>('/api/subscriptions'),
        fetchJSON<SubscriptionPlanDTO[]>('/api/plans?all=true'),
        fetchJSON<StatsDTO>('/api/stats'),
      ])
      setSubs(s)
      setPlans(p)
      setStats(st)
    } catch {
      toast({ title: 'Failed to load subscriptions', variant: 'destructive' })
    }
  }

  useEffect(() => {
    load()
  }, [])

  const patch = async (id: string, body: Record<string, unknown>, msg: string) => {
    setBusyId(id)
    try {
      const updated = await fetchJSON<SubscriptionDTO>(`/api/subscriptions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      setSubs((prev) => prev?.map((s) => (s.id === id ? updated : s)) ?? null)
      toast({ title: msg })
      load()
      onChanged()
    } catch (e) {
      toast({ title: 'Update failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setBusyId(null)
    }
  }

  const generateToday = async () => {
    setGenerating(true)
    try {
      const r = await fetchJSON<{ created: number; skipped: number; notDue: number; activeTotal: number }>(
        '/api/subscriptions/generate-today',
        { method: 'POST' }
      )
      toast({
        title: `🍽️ ${r.created} delivery order${r.created === 1 ? '' : 's'} created`,
        description: `${r.skipped} already generated today · ${r.notDue} not scheduled for today`,
      })
      load()
      onChanged()
    } catch (e) {
      toast({ title: 'Generation failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setGenerating(false)
    }
  }

  const upcoming = useMemo(() => {
    if (!subs) return []
    return subs
      .filter((s) => s.status === 'active')
      .map((s) => ({ ref: s.reference, name: s.client.name, days: daysUntil(s.renewalDate) }))
      .filter((s) => s.days <= 7)
      .sort((a, b) => a.days - b.days)
  }, [subs])

  return (
    <div className="space-y-4">
      {/* ---------- Operations strip ---------- */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-semibold">Subscription operations</h3>
            <p className="text-sm text-muted-foreground">
              {stats
                ? `MRR ${fmtEGP(stats.subscriptionMRR)} · ${stats.activeSubscriptions} active · ${stats.expiringSubscriptions} expiring ≤7 days · ${stats.todayDeliveries} delivery orders today`
                : 'Loading…'}
            </p>
            {upcoming.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {upcoming.slice(0, 4).map((u) => (
                  <Badge
                    key={u.ref}
                    variant="outline"
                    className={u.days < 0 ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700'}
                  >
                    {u.ref} {u.name.split(' ')[0]} · {u.days < 0 ? 'expired' : `in ${u.days}d`}
                  </Badge>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="gap-1.5" onClick={generateToday} disabled={generating}>
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChefHat className="h-4 w-4" />}
              Generate today&apos;s orders
            </Button>
            <Button
              variant="outline"
              className="gap-1.5"
              onClick={() => {
                window.open('/api/export/subscriptions', '_blank')
                toast({ title: '📊 Subscriptions CSV exported', description: 'Ready for your accounting system.' })
              }}
            >
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ---------- Subscriptions table ---------- */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <h3 className="font-semibold">Client subscriptions</h3>
          <p className="text-sm text-muted-foreground">
            {subs ? `${subs.length} subscription${subs.length === 1 ? '' : 's'} — 30-day cycles, snapshots keep history accurate` : 'Loading...'}
          </p>

          {!subs ? (
            <div className="mt-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : subs.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No subscriptions yet — customers can subscribe from the Plans page on the website.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reference</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead className="hidden md:table-cell">Plan</TableHead>
                    <TableHead className="text-right">Monthly</TableHead>
                    <TableHead>Renewal</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subs.map((s) => {
                    const st = SUB_STATUS.find((x) => x.value === s.status)
                    const d = daysUntil(s.renewalDate)
                    const expired = s.status === 'active' && d < 0
                    return (
                      <TableRow key={s.id} className={busyId === s.id ? 'opacity-50' : ''}>
                        <TableCell>
                          <p className="font-mono text-xs font-semibold">{s.reference}</p>
                          <p className="text-xs text-muted-foreground">since {fmtDate(s.startDate)}</p>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm font-medium">{s.client.name}</p>
                          <p className="text-xs text-muted-foreground">{s.client.phone}</p>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <p className="text-sm">{s.plan.emoji} {s.plan.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {s.mealsPerDay} meals/day · {s.targetCalories.toLocaleString()} kcal
                          </p>
                          <button
                            onClick={() => setMealsEditing(s)}
                            className="mt-1 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                            title="View / edit the meals this client chose"
                          >
                            <UtensilsCrossed className="h-3 w-3" /> {s.meals.length} meals chosen
                          </button>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="text-sm font-bold text-emerald-700">{fmtEGP(s.price)}</span>
                        </TableCell>
                        <TableCell>
                          <p className="text-xs">{fmtDate(s.renewalDate)}</p>
                          {s.status === 'active' && (
                            <Badge
                              variant="outline"
                              className={`mt-0.5 text-[10px] ${expired ? 'border-red-200 bg-red-50 text-red-700' : d <= 7 ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-gray-200 bg-gray-50 text-gray-500'}`}
                            >
                              {expired ? 'expired' : `in ${d}d`}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={expired ? 'border-red-200 bg-red-50 text-red-700' : st?.color}>
                            {expired ? 'Expired' : st?.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <button
                            onClick={() =>
                              patch(
                                s.id,
                                { paymentStatus: s.paymentStatus === 'paid' ? 'unpaid' : 'paid' },
                                `Payment marked ${s.paymentStatus === 'paid' ? 'unpaid' : 'paid'}`
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                              s.paymentStatus === 'paid'
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'border-gray-200 bg-gray-50 text-gray-500 hover:bg-gray-100'
                            }`}
                            title="Toggle payment status"
                          >
                            {s.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                          </button>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-0.5">
                            {s.status !== 'cancelled' && (
                              <Button
                                variant="ghost" size="icon" className="h-8 w-8"
                                onClick={() => patch(s.id, { status: s.status === 'paused' ? 'active' : 'paused' }, s.status === 'paused' ? 'Subscription resumed' : 'Subscription paused')}
                                title={s.status === 'paused' ? 'Resume' : 'Pause'}
                                aria-label={s.status === 'paused' ? 'Resume subscription' : 'Pause subscription'}
                              >
                                {s.status === 'paused' ? <Play className="h-4 w-4 text-emerald-600" /> : <Pause className="h-4 w-4" />}
                              </Button>
                            )}
                            {s.status !== 'cancelled' && (
                              <Button
                                variant="ghost" size="icon" className="h-8 w-8"
                                onClick={() => patch(s.id, { renew: true }, `Renewed until ${fmtDate(new Date(new Date(s.renewalDate).getTime() + 30 * 86400000))}`)}
                                title="Renew +30 days"
                                aria-label="Renew subscription 30 days"
                              >
                                <CalendarPlus className="h-4 w-4 text-emerald-600" />
                              </Button>
                            )}
                            {s.status !== 'cancelled' && (
                              <Button
                                variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600"
                                onClick={() => patch(s.id, { status: 'cancelled' }, 'Subscription cancelled')}
                                title="Cancel subscription"
                                aria-label="Cancel subscription"
                              >
                                <X className="h-4 w-4" />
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
      </Card>

      {/* ---------- Plans catalog ---------- */}
      <PlansCatalog plans={plans} onChanged={load} onStatsChanged={onChanged} />

      {/* ---------- Client's chosen meals (view / edit) ---------- */}
      <MealsEditDialog subscription={mealsEditing} onClose={() => setMealsEditing(null)} onSaved={load} />
    </div>
  )
}

function MealsEditDialog({
  subscription,
  onClose,
  onSaved,
}: {
  subscription: SubscriptionDTO | null
  onClose: () => void
  onSaved: () => void
}) {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (!subscription) return
    setSelected(subscription.meals.map((m) => m.productId).filter((x): x is string => Boolean(x)))
    setProducts(null)
    fetchJSON<Product[]>('/api/products')
      .then(setProducts)
      .catch(() => setProducts([]))
  }, [subscription])

  // The plan includes EXACTLY mealsPerDay meals — mandatory, not a minimum.
  const requiredCount = subscription?.mealsPerDay ?? 2
  const legacy = subscription ? subscription.meals.filter((m) => !m.productId) : []
  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const save = async () => {
    if (!subscription) return
    if (selected.length !== requiredCount) {
      toast({ title: `This plan includes exactly ${requiredCount} meals — select ${requiredCount} to save`, variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      await fetchJSON(`/api/subscriptions/${subscription.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ mealIds: selected }),
      })
      toast({ title: '✅ Meal selection updated', description: `${subscription.reference} now has ${selected.length} chosen meals.` })
      onSaved()
      onClose()
    } catch (e) {
      toast({ title: 'Update failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={!!subscription} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-emerald-600" /> Meals chosen by {subscription?.client.name}
          </DialogTitle>
          <DialogDescription>
            {subscription?.reference} · {subscription?.plan.emoji} {subscription?.plan.name} — {subscription?.mealsPerDay} meals/day,
            ≈{subscription?.targetCalories.toLocaleString()} kcal. Pick exactly {requiredCount} meals — the client gets these every delivery day.
          </DialogDescription>
        </DialogHeader>

        {legacy.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
            <p className="font-semibold">No longer on the menu (kept for history):</p>
            <p className="mt-1">{legacy.map((m) => `${m.emoji} ${m.name}`).join(' · ')}</p>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-sm">
          <span className={selected.length === requiredCount ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-600'}>
            {selected.length} of {requiredCount} meals selected
          </span>
        </div>

        <MealPicker products={products} selected={selected} onToggle={toggle} maxSelected={requiredCount} compact />

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving || selected.length !== requiredCount} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save meal selection
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PlansCatalog({
  plans,
  onChanged,
  onStatsChanged,
}: {
  plans: SubscriptionPlanDTO[] | null
  onChanged: () => void
  onStatsChanged: () => void
}) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<SubscriptionPlanDTO | null>(null)
  const [form, setForm] = useState(emptyPlanForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<SubscriptionPlanDTO | null>(null)
  const { toast } = useToast()

  const openAdd = () => {
    setEditing(null)
    setForm(emptyPlanForm)
    setDialogOpen(true)
  }

  const openEdit = (p: SubscriptionPlanDTO) => {
    setEditing(p)
    setForm({
      name: p.name,
      emoji: p.emoji,
      description: p.description,
      mealsPerDay: String(p.mealsPerDay),
      daysPerMonth: String(p.daysPerMonth),
      targetCalories: String(p.targetCalories),
      monthlyPrice: String(p.monthlyPrice),
      features: p.features.split('|').join('\n'),
    })
    setDialogOpen(true)
  }

  const save = async () => {
    if (!form.name.trim() || !form.monthlyPrice) {
      toast({ title: 'Name and monthly price are required', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const body = JSON.stringify({
        name: form.name,
        emoji: form.emoji || '📦',
        description: form.description,
        mealsPerDay: Number(form.mealsPerDay),
        daysPerMonth: Number(form.daysPerMonth),
        targetCalories: Number(form.targetCalories),
        monthlyPrice: Number(form.monthlyPrice),
        features: form.features.split('\n').map((f) => f.trim()).filter(Boolean).join('|'),
      })
      if (editing) {
        await fetchJSON(`/api/plans/${editing.id}`, { method: 'PATCH', body })
        toast({ title: '✅ Plan updated' })
      } else {
        await fetchJSON('/api/plans', { method: 'POST', body })
        toast({ title: '✅ Plan created' })
      }
      setDialogOpen(false)
      onChanged()
      onStatsChanged()
    } catch (e) {
      toast({ title: 'Save failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (p: SubscriptionPlanDTO) => {
    try {
      await fetchJSON(`/api/plans/${p.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !p.isActive }) })
      onChanged()
    } catch {
      toast({ title: 'Update failed', variant: 'destructive' })
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      const res = await fetchJSON<{ deactivated?: boolean; deleted?: boolean }>(`/api/plans/${deleting.id}`, { method: 'DELETE' })
      if (res.deleted) {
        toast({ title: 'Plan deleted' })
      } else {
        toast({ title: 'Plan hidden from the website', description: 'It has active subscribers, so we kept its history.' })
      }
      onChanged()
      onStatsChanged()
    } catch {
      toast({ title: 'Delete failed', variant: 'destructive' })
    } finally {
      setDeleting(null)
    }
  }

  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold">Plans catalog</h3>
            <p className="text-sm text-muted-foreground">
              {plans ? `${plans.filter((p) => p.isActive).length} active of ${plans.length} plans — shown on the website` : 'Loading...'}
            </p>
          </div>
          <Button className="gap-1.5" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add plan
          </Button>
        </div>

        {!plans ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plan</TableHead>
                  <TableHead className="text-center">Meals/day</TableHead>
                  <TableHead className="hidden sm:table-cell">Days</TableHead>
                  <TableHead className="text-center">Target</TableHead>
                  <TableHead className="text-right">Price/mo</TableHead>
                  <TableHead className="text-center">Visible</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((p) => (
                  <TableRow key={p.id} className={p.isActive ? '' : 'opacity-60'}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{p.emoji}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{p.name}</p>
                          <p className="max-w-64 truncate text-xs text-muted-foreground">{p.description}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center text-sm font-semibold">{p.mealsPerDay}</TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                      {p.daysPerMonth >= 30 ? '30 · every day' : `${p.daysPerMonth} · Sun–Thu`}
                    </TableCell>
                    <TableCell className="text-center text-xs">{p.targetCalories.toLocaleString()} kcal</TableCell>
                    <TableCell className="text-right text-sm font-semibold">{fmtEGP(p.monthlyPrice)}</TableCell>
                    <TableCell className="text-center">
                      <Switch checked={p.isActive} onCheckedChange={() => toggleActive(p)} aria-label={`Toggle visibility of ${p.name}`} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Add / edit plan dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit plan' : 'Add a monthly plan'}</DialogTitle>
            <DialogDescription>
              Meals per day, target calories and price are snapshotted onto each subscription when a customer subscribes.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-[1fr_80px] gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pl-name">Plan name *</Label>
                <Input id="pl-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Duo" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pl-emoji">Emoji</Label>
                <Input id="pl-emoji" value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} className="text-center text-xl" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pl-desc">Description</Label>
              <Textarea id="pl-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short pitch shown on the pricing card..." rows={2} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Meals / day</Label>
                <Select value={form.mealsPerDay} onValueChange={(v) => setForm({ ...form, mealsPerDay: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">2</SelectItem>
                    <SelectItem value="3">3</SelectItem>
                    <SelectItem value="4">4</SelectItem>
                    <SelectItem value="5">5</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-muted-foreground">Clients pick exactly this many meals</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pl-days">Days / month</Label>
                <Input id="pl-days" type="number" min={1} max={31} value={form.daysPerMonth} onChange={(e) => setForm({ ...form, daysPerMonth: e.target.value })} />
                <p className="text-[10px] text-muted-foreground">30 = every day, 22 = Sun–Thu</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pl-price">Price EGP *</Label>
                <Input id="pl-price" type="number" inputMode="decimal" min={0} value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })} placeholder="5499" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pl-kcal">Target calories / day</Label>
              <Input id="pl-kcal" type="number" inputMode="numeric" min={200} value={form.targetCalories} onChange={(e) => setForm({ ...form, targetCalories: e.target.value })} />
              <p className="text-[10px] text-muted-foreground">Used to auto-build each day&apos;s delivery menu.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pl-features">Features (one per line)</Label>
              <Textarea id="pl-features" value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder={'2 meals per day\nSun–Thu deliveries\nFree delivery'} rows={4} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Save changes' : 'Add plan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              If this plan has subscribers it will be hidden from the website instead of deleted, so existing
              subscriptions keep their history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
