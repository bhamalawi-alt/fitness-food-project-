'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2, Flame, Loader2, Minus, Plus, ShoppingBag, Store, Trash2, Truck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useToast } from '@/hooks/use-toast'
import { cartTotals, useCart } from '@/lib/store'
import { calculateCalories } from '@/lib/calories'
import type { UserProfile } from '@/lib/profile-store'
import { DELIVERY_FEE, type OrderDTO } from '@/lib/types'
import { fetchJSON, fmtEGP } from '@/lib/api'

interface CartScreenProps {
  profile: UserProfile
  onGoToMenu: () => void
}

/** Mobile Box — items, nutrition vs target, checkout prefilled from the profile. */
export function CartScreen({ profile, onGoToMenu }: CartScreenProps) {
  const items = useCart((s) => s.items)
  const setQty = useCart((s) => s.setQty)
  const remove = useCart((s) => s.remove)
  const clear = useCart((s) => s.clear)
  const { toast } = useToast()

  const [mode, setMode] = useState<'delivery' | 'pickup'>('delivery')
  const [form, setForm] = useState({ name: profile.name, phone: profile.phone, email: '', address: '', notes: '' })
  const [payment, setPayment] = useState('cod')
  const [submitting, setSubmitting] = useState(false)
  const [placed, setPlaced] = useState<OrderDTO | null>(null)

  const totals = useMemo(() => cartTotals(items), [items])
  const result = useMemo(() => calculateCalories(profile), [profile])
  const deliveryFee = mode === 'delivery' ? DELIVERY_FEE : 0
  const grandTotal = totals.subtotal + deliveryFee
  const fitsTarget = totals.calories <= result.target

  const handleCheckout = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast({ title: 'Name and phone are required', variant: 'destructive' })
      return
    }
    if (mode === 'delivery' && !form.address.trim()) {
      toast({ title: 'Delivery address is required', variant: 'destructive' })
      return
    }
    setSubmitting(true)
    try {
      const order = await fetchJSON<OrderDTO>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer: { name: form.name, phone: form.phone, email: form.email, address: form.address },
          items: items.map((i) => ({ productId: i.productId, name: i.name, quantity: i.quantity })),
          deliveryFee,
          paymentMethod: payment,
          notes: form.notes,
        }),
      })
      setPlaced(order)
      clear()
      toast({ title: 'Order placed!', description: `Order ${order.orderNumber} received.` })
    } catch (e) {
      toast({ title: 'Could not place order', description: e instanceof Error ? e.message : 'Please try again.', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  /* ---------- Success ---------- */
  if (placed) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 px-6 py-10 text-center">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100"
        >
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
        </motion.div>
        <div>
          <h1 className="text-xl font-extrabold">Order confirmed!</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Thanks {placed.client.name.split(' ')[0]}! Your reference is
          </p>
          <p className="mt-2 rounded-xl bg-emerald-50 px-4 py-2 font-mono text-lg font-bold tracking-wider text-emerald-700">
            {placed.orderNumber}
          </p>
        </div>
        <div className="w-full rounded-2xl border bg-gray-50 p-4 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Total</span><span className="font-semibold">{fmtEGP(placed.total)}</span></div>
          <div className="mt-1 flex justify-between"><span className="text-muted-foreground">Payment</span><span className="font-semibold capitalize">{placed.paymentMethod === 'cod' ? 'Cash on delivery' : placed.paymentMethod}</span></div>
          <div className="mt-1 flex justify-between"><span className="text-muted-foreground">Total calories</span><span className="font-semibold">{placed.totalCalories.toLocaleString()} kcal</span></div>
        </div>
        <p className="text-xs text-muted-foreground">We&apos;ll call you on {placed.client.phone} to confirm the delivery time.</p>
        <Button className="w-full" variant="outline" onClick={() => setPlaced(null)}>Done</Button>
      </div>
    )
  }

  /* ---------- Empty ---------- */
  if (items.length === 0) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-3 px-6 py-10 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-100 text-4xl">🥗</div>
        <h1 className="text-lg font-bold">Your box is empty</h1>
        <p className="max-w-[240px] text-sm text-muted-foreground">
          Add meals from the marketplace, or start from today&apos;s suggested plan on the Home tab.
        </p>
        <Button className="mt-2" onClick={onGoToMenu}>Browse marketplace</Button>
      </div>
    )
  }

  /* ---------- Items + checkout ---------- */
  return (
    <div className="px-4 pb-8 pt-5">
      <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
        <ShoppingBag className="h-5 w-5 text-emerald-600" /> Your box
      </h1>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {totals.count} item{totals.count === 1 ? '' : 's'} · {totals.calories.toLocaleString()} kcal total
      </p>

      {/* Items */}
      <ul className="mt-4 space-y-2.5">
        {items.map((i) => (
          <li key={i.productId} className="flex gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 to-lime-50 text-2xl">
              {i.emoji}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{i.name}</p>
              <p className="text-xs text-muted-foreground">{i.calories} kcal · {fmtEGP(i.price)}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex items-center rounded-full border">
                  <button
                    className="flex h-8 w-8 items-center justify-center rounded-l-full text-muted-foreground active:bg-gray-50"
                    onClick={() => setQty(i.productId, i.quantity - 1)}
                    aria-label={`Decrease ${i.name} quantity`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold">{i.quantity}</span>
                  <button
                    className="flex h-8 w-8 items-center justify-center rounded-r-full text-muted-foreground active:bg-gray-50"
                    onClick={() => setQty(i.productId, i.quantity + 1)}
                    aria-label={`Increase ${i.name} quantity`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  className="flex h-8 w-8 items-center justify-center rounded-full text-red-400 active:bg-red-50"
                  onClick={() => remove(i.productId)}
                  aria-label={`Remove ${i.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <span className="ml-auto text-sm font-extrabold">{fmtEGP(i.price * i.quantity)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Nutrition vs target */}
      <div className={`mt-4 rounded-2xl border p-3.5 ${fitsTarget ? 'border-emerald-200 bg-emerald-50/60' : 'border-amber-200 bg-amber-50/60'}`}>
        <p className="flex items-center gap-1.5 text-sm font-bold">
          <Flame className={`h-4 w-4 ${fitsTarget ? 'text-emerald-600' : 'text-amber-600'}`} /> vs your daily target
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {totals.calories.toLocaleString()} / {result.target.toLocaleString()} kcal —{' '}
          {fitsTarget
            ? `${result.target - totals.calories} kcal under, fits your goal ✅`
            : `${totals.calories - result.target} kcal over target`}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-lg bg-white/70 p-1.5"><p className="font-bold">{totals.protein}g</p><p className="text-muted-foreground">protein</p></div>
          <div className="rounded-lg bg-white/70 p-1.5"><p className="font-bold">{totals.carbs}g</p><p className="text-muted-foreground">carbs</p></div>
          <div className="rounded-lg bg-white/70 p-1.5"><p className="font-bold">{totals.fat}g</p><p className="text-muted-foreground">fat</p></div>
        </div>
      </div>

      {/* Fulfilment */}
      <div className="mt-4">
        <Label className="text-sm font-bold">Fulfilment</Label>
        <RadioGroup value={mode} onValueChange={(v) => setMode(v as 'delivery' | 'pickup')} className="mt-2 grid grid-cols-2 gap-2">
          <Label
            className={`flex cursor-pointer items-center gap-2 rounded-2xl border-2 p-3 text-sm font-normal ${mode === 'delivery' ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200'}`}
          >
            <RadioGroupItem value="delivery" />
            <Truck className="h-4 w-4 text-emerald-600" />
            <span>Delivery<br /><span className="text-xs text-muted-foreground">{fmtEGP(DELIVERY_FEE)}</span></span>
          </Label>
          <Label
            className={`flex cursor-pointer items-center gap-2 rounded-2xl border-2 p-3 text-sm font-normal ${mode === 'pickup' ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200'}`}
          >
            <RadioGroupItem value="pickup" />
            <Store className="h-4 w-4 text-emerald-600" />
            <span>Pickup<br /><span className="text-xs text-muted-foreground">Free</span></span>
          </Label>
        </RadioGroup>
      </div>

      {/* Details */}
      <div className="mt-4 space-y-3">
        <Label className="text-sm font-bold">Your details</Label>
        <div className="grid grid-cols-1 gap-2">
          <div className="space-y-1">
            <Label htmlFor="mc-name" className="text-xs text-muted-foreground">Full name *</Label>
            <Input id="mc-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ahmed Ali" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="mc-phone" className="text-xs text-muted-foreground">Phone *</Label>
            <Input id="mc-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" inputMode="tel" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="mc-email" className="text-xs text-muted-foreground">Email (optional)</Label>
            <Input id="mc-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" />
          </div>
          {mode === 'delivery' && (
            <div className="space-y-1">
              <Label htmlFor="mc-address" className="text-xs text-muted-foreground">Delivery address *</Label>
              <Textarea id="mc-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Area, street, building, floor, apartment" rows={2} />
            </div>
          )}
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Payment method</Label>
            <RadioGroup value={payment} onValueChange={setPayment} className="grid grid-cols-3 gap-2">
              {[
                { v: 'cod', label: 'Cash' },
                { v: 'card', label: 'Card' },
                { v: 'wallet', label: 'Wallet' },
              ].map((p) => (
                <Label
                  key={p.v}
                  className={`flex cursor-pointer items-center justify-center rounded-xl border px-2 py-2.5 text-center text-xs font-normal ${payment === p.v ? 'border-emerald-600 bg-emerald-50 font-semibold' : 'border-gray-200'}`}
                >
                  <RadioGroupItem value={p.v} className="sr-only" />
                  {p.label}
                </Label>
              ))}
            </RadioGroup>
          </div>
          <div className="space-y-1">
            <Label htmlFor="mc-notes" className="text-xs text-muted-foreground">Notes (allergies, delivery time...)</Label>
            <Textarea id="mc-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="e.g. no nuts, deliver after 6 PM" rows={2} />
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="mt-5 rounded-2xl border bg-white p-4 shadow-sm">
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{fmtEGP(totals.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Delivery</span><span>{deliveryFee === 0 ? 'Free' : fmtEGP(deliveryFee)}</span></div>
          <Separator className="my-2" />
          <div className="flex justify-between text-base font-extrabold"><span>Total</span><span className="text-emerald-700">{fmtEGP(grandTotal)}</span></div>
        </div>
        <Button className="mt-3 h-12 w-full gap-2" size="lg" onClick={handleCheckout} disabled={submitting}>
          {submitting ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Placing order...</>
          ) : (
            <>Place order · {fmtEGP(grandTotal)}</>
          )}
        </Button>
      </div>
    </div>
  )
}
