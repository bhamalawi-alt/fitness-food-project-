'use client'

import { useEffect, useState } from 'react'
import { Flame, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { fetchJSON, fmtEGP } from '@/lib/api'
import { CATEGORIES, type Product } from '@/lib/types'

const emptyForm = {
  name: '',
  description: '',
  category: 'main',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
  price: '',
  emoji: '🍽️',
}

export function ProductsTab({ onChanged }: { onChanged: () => void }) {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const { toast } = useToast()

  const load = async () => {
    try {
      setProducts(await fetchJSON<Product[]>('/api/products?all=true'))
    } catch {
      toast({ title: 'Failed to load menu', variant: 'destructive' })
    }
  }

  useEffect(() => {
    load()
  }, [])

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({
      name: p.name,
      description: p.description,
      category: p.category,
      calories: String(p.calories),
      protein: String(p.protein),
      carbs: String(p.carbs),
      fat: String(p.fat),
      price: String(p.price),
      emoji: p.emoji,
    })
    setDialogOpen(true)
  }

  const save = async () => {
    if (!form.name.trim() || !form.calories || !form.price) {
      toast({ title: 'Name, calories and price are required', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const body = JSON.stringify({
        name: form.name,
        description: form.description,
        category: form.category,
        calories: Number(form.calories),
        protein: Number(form.protein) || 0,
        carbs: Number(form.carbs) || 0,
        fat: Number(form.fat) || 0,
        price: Number(form.price),
        emoji: form.emoji || '🍽️',
      })
      const saved = editing
        ? await fetchJSON<Product>(`/api/products/${editing.id}`, { method: 'PATCH', body })
        : await fetchJSON<Product>('/api/products', { method: 'POST', body })
      setProducts((prev) =>
        editing ? prev?.map((p) => (p.id === saved.id ? saved : p)) ?? null : prev ? [saved, ...prev] : [saved]
      )
      toast({ title: editing ? '✅ Meal updated' : '✅ Meal added to the menu' })
      setDialogOpen(false)
      onChanged()
    } catch (e) {
      toast({ title: 'Save failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (p: Product) => {
    try {
      const updated = await fetchJSON<Product>(`/api/products/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !p.isActive }),
      })
      setProducts((prev) => prev?.map((x) => (x.id === p.id ? updated : x)) ?? null)
      onChanged()
    } catch {
      toast({ title: 'Update failed', variant: 'destructive' })
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      const res = await fetchJSON<{ deactivated?: boolean; deleted?: boolean }>(`/api/products/${deleting.id}`, { method: 'DELETE' })
      if (res.deleted) {
        setProducts((prev) => prev?.filter((x) => x.id !== deleting.id) ?? null)
        toast({ title: 'Meal deleted' })
      } else {
        await load()
        toast({ title: 'Meal hidden from the menu', description: 'It exists in past orders, so we kept its history and deactivated it.' })
      }
      onChanged()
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
            <h3 className="font-semibold">Menu management</h3>
            <p className="text-sm text-muted-foreground">
              {products ? `${products.filter((p) => p.isActive).length} active of ${products.length} meals` : 'Loading...'}
            </p>
          </div>
          <Button className="gap-1.5" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add meal
          </Button>
        </div>

        {!products ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Meal</TableHead>
                  <TableHead className="hidden md:table-cell">Category</TableHead>
                  <TableHead className="text-center">Calories</TableHead>
                  <TableHead className="hidden lg:table-cell">Macros (P/C/F)</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-center">Visible</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id} className={p.isActive ? '' : 'opacity-60'}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{p.emoji}</span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{p.name}</p>
                          <p className="max-w-64 truncate text-xs text-muted-foreground">{p.description}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="secondary" className="capitalize">{CATEGORIES.find((c) => c.value === p.category)?.label ?? p.category}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="inline-flex items-center gap-1 text-sm font-semibold">
                        <Flame className="h-3.5 w-3.5 text-orange-500" /> {p.calories}
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                      {p.protein}g / {p.carbs}g / {p.fat}g
                    </TableCell>
                    <TableCell className="text-right font-semibold">{fmtEGP(p.price)}</TableCell>
                    <TableCell className="text-center">
                      <Switch checked={p.isActive} onCheckedChange={() => toggleActive(p)} aria-label={`Toggle visibility of ${p.name}`} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500 hover:text-red-600"
                          onClick={() => setDeleting(p)}
                          aria-label={`Delete ${p.name}`}
                        >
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

      {/* ---------- Add / edit dialog ---------- */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit meal' : 'Add a new meal'}</DialogTitle>
            <DialogDescription>Calories and macros are shown to customers and power the calculator.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-[1fr_80px] gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pf-name">Meal name *</Label>
                <Input id="pf-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Grilled Chicken & Quinoa Bowl" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pf-emoji">Emoji</Label>
                <Input id="pf-emoji" value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} className="text-center text-xl" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-desc">Description</Label>
              <Textarea id="pf-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short, tasty description..." rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>{c.emoji} {c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pf-price">Price (EGP) *</Label>
                <Input id="pf-price" type="number" inputMode="decimal" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="180" />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="pf-cal" className="text-xs">Calories *</Label>
                <Input id="pf-cal" type="number" inputMode="numeric" min={0} value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} placeholder="450" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pf-p" className="text-xs">Protein g</Label>
                <Input id="pf-p" type="number" inputMode="numeric" min={0} value={form.protein} onChange={(e) => setForm({ ...form, protein: e.target.value })} placeholder="42" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pf-c" className="text-xs">Carbs g</Label>
                <Input id="pf-c" type="number" inputMode="numeric" min={0} value={form.carbs} onChange={(e) => setForm({ ...form, carbs: e.target.value })} placeholder="38" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pf-f" className="text-xs">Fat g</Label>
                <Input id="pf-f" type="number" inputMode="numeric" min={0} value={form.fat} onChange={(e) => setForm({ ...form, fat: e.target.value })} placeholder="14" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Save changes' : 'Add meal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ---------- Delete confirm ---------- */}
      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              If this meal appears in past orders it will be hidden from the menu instead of deleted, so your
              sales history stays accurate for accounting.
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
