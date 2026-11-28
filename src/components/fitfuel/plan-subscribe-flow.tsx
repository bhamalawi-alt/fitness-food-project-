'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, CalendarCheck, Check, CheckCircle2, Flame, Loader2, PartyPopper, Repeat, Truck, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/use-toast'
import { MealPicker } from '@/components/fitfuel/meal-picker'
import { fetchJSON, fmtDate, fmtEGP } from '@/lib/api'
import type { Product, SubscriptionDTO, SubscriptionPlanDTO } from '@/lib/types'

function todayLocal(): string {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

interface PlanSubscribeFlowProps {
  plan: SubscriptionPlanDTO
  /** go back to the plans listing */
  onExit: () => void
  /** render inside the mobile app shell: single column, sticky bottom bar */
  inApp?: boolean
}

/**
 * Step 2 + 3 of subscribing: after the client PICKS A PLAN they CHOOSE
 * EXACTLY plan.mealsPerDay MEALS from the menu listing (the rest lock once
 * the quota is full), then leave their details and start the subscription.
 * No separate cart — one plan, one flow.
 */
export function PlanSubscribeFlow({ plan, onExit, inApp }: PlanSubscribeFlowProps) {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [step, setStep] = useState<'meals' | 'details' | 'success'>('meals')
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', startDate: todayLocal(), notes: '' })
  const [submitting, setSubmitting] = useState(false)
  const [placed, setPlaced] = useState<SubscriptionDTO | null>(null)
  const { toast } = useToast()

  // The plan includes EXACTLY this many meals — mandatory, not a minimum.
  const requiredCount = plan.mealsPerDay
  const productById = useMemo(() => new Map((products ?? []).map((p) => [p.id, p])), [products])
  const chosenMeals = useMemo(
    () => selected.map((id) => productById.get(id)).filter((p): p is Product => Boolean(p)),
    [selected, productById]
  )
  const valid =
    form.name.trim() !== '' && form.phone.trim() !== '' && form.address.trim() !== '' && selected.length === requiredCount

  useEffect(() => {
    fetchJSON<Product[]>('/api/products')
      .then(setProducts)
      .catch(() => {
        setProducts([])
        toast({ title: 'Could not load the menu', description: 'Please refresh the page.', variant: 'destructive' })
      })
  }, [toast])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [step])

  const toggle = (productId: string) =>
    setSelected((prev) => (prev.includes(productId) ? prev.filter((x) => x !== productId) : [...prev, productId]))

  const submit = async () => {
    if (!valid) {
      toast({
        title: 'Almost there',
        description: `Please fill in your name, phone and address, and pick exactly ${requiredCount} meals for this plan.`,
        variant: 'destructive',
      })
      return
    }
    setSubmitting(true)
    try {
      const sub = await fetchJSON<SubscriptionDTO>('/api/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          planId: plan.id,
          mealIds: selected,
          customer: { name: form.name, phone: form.phone, email: form.email, address: form.address },
          startDate: form.startDate,
          notes: form.notes,
        }),
      })
      setPlaced(sub)
      setStep('success')
      toast({ title: '🎉 Subscription started!', description: `Reference ${sub.reference}` })
    } catch (e) {
      toast({
        title: 'Could not start your subscription',
        description: e instanceof Error ? e.message : 'Please try again.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const steps = [
    { n: 1, label: 'Plan' },
    { n: 2, label: 'Choose meals' },
    { n: 3, label: 'Your details' },
  ]
  const activeStep = step === 'meals' ? 2 : 3

  return (
    <div className={inApp ? 'w-full px-4 py-5 pb-36' : 'mx-auto max-w-6xl px-4 py-8 pb-32 sm:px-6'}>
      {/* ---------- Flow header ---------- */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={step === 'details' ? () => setStep('meals') : onExit}>
          <ArrowLeft className="h-4 w-4" /> {step === 'details' ? 'Back to meals' : 'All plans'}
        </Button>
        {/* Stepper */}
        <ol className="flex items-center gap-1.5 sm:gap-2" aria-label="Subscription steps">
          {steps.map((s, i) => {
            const done = step === 'success' || s.n < activeStep
            const active = step !== 'success' && s.n === activeStep
            return (
              <li key={s.n} className="flex items-center gap-1.5 sm:gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : active
                        ? 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-600'
                        : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : s.n}
                </span>
                <span className={`${inApp ? 'hidden' : 'hidden text-xs font-medium sm:inline'} ${active ? 'text-emerald-700' : done ? 'text-gray-700' : 'text-gray-400'}`}>
                  {s.label}
                </span>
                {i < steps.length - 1 && <span className="h-px w-4 bg-gray-200 sm:w-6" />}
              </li>
            )
          })}
        </ol>
      </div>

      {/* ---------- Plan summary strip ---------- */}
      <Card className="mt-4 border-emerald-200 bg-gradient-to-r from-emerald-50 to-lime-50/60">
        <CardContent className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl shadow-sm">{plan.emoji}</div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold">{plan.name}</h2>
              <Badge variant="outline" className="border-emerald-300 bg-white/70 text-emerald-700">
                <Check className="mr-1 h-3 w-3" /> Plan selected
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {plan.mealsPerDay} meal{plan.mealsPerDay > 1 ? 's' : ''}/day · {plan.daysPerMonth >= 30 ? 'every day' : 'Sun–Thu'} ·
              ≈{plan.targetCalories.toLocaleString()} kcal/day
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold text-emerald-700">{fmtEGP(plan.monthlyPrice)}</p>
            <p className="text-xs text-muted-foreground">per month · delivery free</p>
          </div>
        </CardContent>
      </Card>

      {/* ================= STEP 2 — CHOOSE MEALS ================= */}
      {step === 'meals' && (
        <div className="mt-6">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Choose your {requiredCount} meals</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Your <strong>{plan.name}</strong> includes <strong>exactly {requiredCount} meal{requiredCount > 1 ? 's' : ''} a day</strong> — choose the
            {' '}{requiredCount} meals you want in your plan. Once you&apos;ve picked {requiredCount}, the remaining meals
            lock; deselect one of yours any time to swap it.
            {requiredCount >= 3 && ' Tip: for full-day plans, mix in some breakfasts and snacks.'}
          </p>

          <div className="mt-5">
            <MealPicker products={products} selected={selected} onToggle={toggle} maxSelected={requiredCount} inApp={inApp} />
          </div>

          {/* Sticky continue bar */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className={
              inApp
                ? 'sticky bottom-4 z-30 flex justify-center'
                : 'fixed inset-x-0 bottom-4 z-30 flex justify-center px-4'
            }
          >
            <div className="flex w-full max-w-md items-center justify-between gap-3 rounded-full border bg-white/95 py-2 pl-5 pr-2 shadow-xl backdrop-blur">
              <span className={`flex items-center gap-2 text-sm font-semibold ${selected.length === requiredCount ? 'text-emerald-700' : 'text-gray-600'}`}>
                {selected.length === requiredCount ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <Flame className="h-4 w-4 shrink-0" />
                )}
                <span>
                  {selected.length} of {requiredCount} meals selected
                  {selected.length < requiredCount && (
                    <span className="font-normal text-muted-foreground"> · {requiredCount - selected.length} more needed</span>
                  )}
                </span>
              </span>
              <Button
                className="gap-1.5 rounded-full"
                disabled={selected.length !== requiredCount}
                onClick={() => setStep('details')}
              >
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ================= STEP 3 — DETAILS ================= */}
      {step === 'details' && (
        <div className={inApp ? 'mt-6 space-y-6' : 'mt-6 grid gap-6 lg:grid-cols-[1fr_380px]'}>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Your details</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Where should we deliver your <strong>{plan.name}</strong> meals?
            </p>

            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sf-name">Full name *</Label>
                  <Input id="sf-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Mona Adel" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sf-phone">Phone *</Label>
                  <Input id="sf-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" inputMode="tel" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sf-email">Email (optional)</Label>
                <Input id="sf-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sf-address">Delivery address *</Label>
                <Textarea id="sf-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Area, street, building, floor, apartment" rows={2} />
              </div>
              <div className={inApp ? 'grid grid-cols-1 gap-3' : 'grid gap-3 sm:grid-cols-2'}>
                <div className="space-y-1.5">
                  <Label htmlFor="sf-start">Start date</Label>
                  <Input id="sf-start" type="date" value={form.startDate} min={todayLocal()} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Billing</Label>
                  <div className="flex h-9 items-center rounded-md border bg-gray-50 px-3 text-sm text-muted-foreground">
                    {fmtEGP(plan.monthlyPrice)} / 30 days
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sf-notes">Notes (allergies, preferences...)</Label>
                <Textarea id="sf-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="e.g. lactose-free, no fish" rows={2} />
              </div>
            </div>
          </div>

          {/* Summary sidebar */}
          <div className={inApp ? undefined : 'lg:sticky lg:top-24 lg:self-start'}>
            <Card>
              <CardContent className="p-5">
                <h3 className="font-semibold">Your subscription</h3>
                <div className="mt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Plan</span>
                    <span className="font-semibold">{plan.emoji} {plan.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Meals</span>
                    <span className="font-semibold">{plan.mealsPerDay}/day · {plan.daysPerMonth >= 30 ? 'every day' : 'Sun–Thu'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery</span>
                    <span className="font-medium text-emerald-600">Free</span>
                  </div>
                  <Separator className="my-2" />
                  <div className="flex justify-between text-base font-bold">
                    <span>Total / month</span>
                    <span className="text-emerald-700">{fmtEGP(plan.monthlyPrice)}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Billed every 30 days · first payment collected on your first delivery
                  </p>
                </div>

                {/* Chosen meals */}
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Your meals ({chosenMeals.length})</p>
                    <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs text-muted-foreground" onClick={() => setStep('meals')}>
                      <ArrowLeft className="h-3 w-3" /> Edit
                    </Button>
                  </div>
                  <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1">
                    {chosenMeals.map((m) => (
                      <div key={m.id} className="flex items-center gap-2 rounded-lg border bg-white px-2.5 py-1.5">
                        <span className="text-lg">{m.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium">{m.name}</p>
                          <p className="text-[10px] text-muted-foreground">{m.calories} kcal · {m.protein}g protein</p>
                        </div>
                        <button
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-gray-400 hover:bg-red-50 hover:text-red-600"
                          onClick={() => toggle(m.id)}
                          aria-label={`Remove ${m.name} from your selection`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {chosenMeals.length !== requiredCount && (
                      <p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
                        This plan includes exactly {requiredCount} meals —{' '}
                        {chosenMeals.length < requiredCount
                          ? `go back and add ${requiredCount - chosenMeals.length} more.`
                          : `go back and remove ${chosenMeals.length - requiredCount}.`}
                      </p>
                    )}
                  </div>
                </div>

                <Button className="mt-4 w-full gap-2" size="lg" onClick={submit} disabled={submitting || !valid}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Starting subscription...
                    </>
                  ) : (
                    <>Start my subscription</>
                  )}
                </Button>
                <p className="mt-2 text-center text-[11px] text-muted-foreground">
                  <Repeat className="mr-1 inline h-3 w-3" /> 30-day cycle · pause or cancel anytime
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ================= SUCCESS ================= */}
      {step === 'success' && placed && (
        <div className="mx-auto mt-8 max-w-lg">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
              <PartyPopper className="h-10 w-10 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">You&apos;re subscribed!</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Thanks {placed.client.name.split(' ')[0]}! Your subscription reference is
              </p>
              <p className="mt-2 rounded-lg bg-emerald-50 px-4 py-2 font-mono text-lg font-bold tracking-wider text-emerald-700">
                {placed.reference}
              </p>
            </div>
            <div className="w-full space-y-1.5 rounded-lg border bg-gray-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Plan</span>
                <span className="font-semibold">{placed.plan.emoji} {placed.plan.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Your meals</span>
                <span className="font-semibold">{placed.meals.length} chosen</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Monthly price</span>
                <span className="font-semibold">{fmtEGP(placed.price)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Starts</span>
                <span className="font-semibold">{fmtDate(placed.startDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">First renewal</span>
                <span className="font-semibold">{fmtDate(placed.renewalDate)}</span>
              </div>
            </div>
            <div className="w-full rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-left text-xs text-emerald-900">
              <p className="flex items-center gap-1.5 font-semibold"><Truck className="h-3.5 w-3.5" /> What happens next</p>
              <p className="mt-1">
                We&apos;ll call you on {placed.client.phone} to confirm the details. Your {placed.mealsPerDay} chosen
                meal{placed.mealsPerDay > 1 ? 's' : ''} arrive{placed.mealsPerDay > 1 ? '' : 's'} fresh on every
                delivery day.
              </p>
            </div>
            <div className="flex w-full gap-2">
              <Button variant="outline" className="flex-1 gap-1.5" onClick={onExit}>
                <CalendarCheck className="h-4 w-4" /> Browse other plans
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
