'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarCheck, Check, Flame, LogIn, Plus, RefreshCw, Scale, Sparkles, Target, TrendingDown, TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { useCart } from '@/lib/store'
import { buildMealPlan, calculateCalories, GOALS } from '@/lib/calories'
import { goalProgress, useProfile, type UserProfile } from '@/lib/profile-store'
import { fmtEGP } from '@/lib/api'
import type { Product, SubscriptionPlanDTO } from '@/lib/types'

interface HomeScreenProps {
  profile: UserProfile
  products: Product[] | null
  plans: SubscriptionPlanDTO[] | null
  /** open a plan's subscribe flow from the home CTA */
  onSubscribe: (plan: SubscriptionPlanDTO) => void
  onGoToMenu: () => void
}

/** Personalised dashboard — greeting, calorie ring, suggested day, plan & progress. */
export function HomeScreen({ profile, products, plans, onSubscribe, onGoToMenu }: HomeScreenProps) {
  const { toast } = useToast()
  const logWeight = useProfile((s) => s.logWeight)
  const addMany = useCart((s) => s.addMany)
  const items = useCart((s) => s.items)
  const [shuffleSeed, setShuffleSeed] = useState(0)
  const [weighOpen, setWeighOpen] = useState(false)
  const [newWeight, setNewWeight] = useState(String(profile.weightKg))
  const [savingWeight, setSavingWeight] = useState(false)

  const result = useMemo(() => calculateCalories(profile), [profile])
  const goalLabel = GOALS.find((g) => g.value === profile.goal)?.label ?? 'Maintain'

  // deterministic suggestion; shuffle bumps the seed for an alternative day
  const suggestedDay = useMemo(
    () => (products && products.length > 0 ? buildMealPlan(products, result.target, shuffleSeed === 0 ? 0 : 0.18) : []),
    [products, result.target, shuffleSeed]
  )

  const plannedCalories = items.reduce((s, i) => s + i.calories * i.quantity, 0)
  const ringPct = Math.min(1, result.target > 0 ? plannedCalories / result.target : 0)
  const C = 2 * Math.PI * 52 // ring circumference

  const recommendedPlan = useMemo(() => {
    if (!plans || plans.length === 0) return null
    return [...plans].sort((a, b) => Math.abs(a.targetCalories - result.target) - Math.abs(b.targetCalories - result.target))[0]
  }, [plans, result.target])

  const progress = goalProgress(profile)
  const toGo = profile.targetWeightKg != null ? Math.abs(profile.weightKg - profile.targetWeightKg) : null

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  const handleAddAll = () => {
    const meals = suggestedDay.map((s) => s.product).filter((p): p is Product => Boolean(p))
    if (meals.length === 0) return
    addMany(meals)
    toast({
      title: `${meals.length} meals added to your box`,
      description: `${meals.reduce((s, p) => s + p.calories, 0).toLocaleString()} kcal · checkout from the Box tab`,
    })
  }

  const handleLogWeight = () => {
    const w = Number.parseFloat(newWeight)
    if (!Number.isFinite(w) || w < 30 || w > 250) {
      toast({ title: 'Enter a valid weight', description: 'Between 30 and 250 kg.', variant: 'destructive' })
      return
    }
    setSavingWeight(true)
    setTimeout(() => {
      logWeight(w)
      setSavingWeight(false)
      setWeighOpen(false)
      toast({ title: 'Weight logged', description: `${w} kg — keep it up! 💪`, duration: 2000 })
    }, 350)
  }

  return (
    <div className="space-y-5 px-4 pb-6 pt-5">
      {/* ---------- Greeting ---------- */}
      <div>
        <p className="text-sm text-muted-foreground">
          {greeting}, <span className="font-semibold text-gray-900">{profile.name.split(' ')[0]}</span> 👋
        </p>
        <h1 className="mt-0.5 text-xl font-extrabold tracking-tight">
          {goalLabel} · {result.target.toLocaleString()} kcal today
        </h1>
      </div>

      {/* ---------- Calorie ring ---------- */}
      <div className="flex items-center gap-5 rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-lime-50/60 p-5">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r="52" fill="none" strokeWidth="11" className="stroke-white" />
            <motion.circle
              cx="60" cy="60" r="52" fill="none" strokeWidth="11" strokeLinecap="round"
              className="stroke-emerald-600"
              strokeDasharray={C}
              initial={{ strokeDashoffset: C }}
              animate={{ strokeDashoffset: C * (1 - ringPct) }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold">{plannedCalories.toLocaleString()}</span>
            <span className="text-[10px] font-medium text-muted-foreground">of {result.target.toLocaleString()} kcal</span>
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
            <Flame className="h-4 w-4" /> Your box = your day
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {plannedCalories === 0
              ? 'Your box is empty — add today\u2019s suggested meals below and the ring fills up.'
              : plannedCalories <= result.target
                ? `Fits your goal with ${result.target - plannedCalories} kcal to spare. Nice.`
                : `${plannedCalories - result.target} kcal over target — swap something lighter.`}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge variant="outline" className="border-emerald-300 bg-white text-emerald-700">BMI {result.bmi}</Badge>
            <Badge variant="outline" className="border-emerald-300 bg-white text-emerald-700">{result.macros.protein}g protein</Badge>
          </div>
        </div>
      </div>

      {/* ---------- Today's suggestions ---------- */}
      <section aria-labelledby="sugg-title">
        <div className="flex items-center justify-between">
          <h2 id="sugg-title" className="flex items-center gap-1.5 text-base font-bold">
            <Sparkles className="h-4 w-4 text-emerald-600" /> Today&apos;s suggested meals
          </h2>
          <button
            onClick={() => setShuffleSeed((s) => s + 1)}
            className="flex h-9 items-center gap-1.5 rounded-full border bg-white px-3 text-xs font-semibold text-gray-600 shadow-sm active:scale-95"
            aria-label="Shuffle suggestions"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Shuffle
          </button>
        </div>
        <ul className="mt-3 space-y-2.5">
          {suggestedDay.map((slot, idx) => (
            <motion.li
              key={`${shuffleSeed}-${slot.slot}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="flex items-center gap-3 rounded-2xl border bg-white p-3 shadow-sm"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 to-lime-50 text-2xl">
                {slot.product?.emoji ?? '🍽️'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">{slot.slot}</p>
                <p className="truncate text-sm font-semibold">{slot.product?.name ?? '—'}</p>
                <p className="text-xs text-muted-foreground">
                  {slot.product ? `${slot.product.calories} kcal · ${fmtEGP(slot.product.price)}` : ''}
                </p>
              </div>
              {slot.product && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 w-9 shrink-0 rounded-full border-emerald-300 p-0 text-emerald-700 hover:bg-emerald-50"
                  onClick={() => {
                    addMany([slot.product as Product])
                    toast({ title: `${slot.product?.emoji} ${slot.product?.name} added`, duration: 1800 })
                  }}
                  aria-label={`Add ${slot.product.name} to box`}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              )}
            </motion.li>
          ))}
        </ul>
        <div className="mt-3 flex gap-2">
          <Button className="h-11 flex-1 gap-1.5" onClick={handleAddAll}>
            <CalendarCheck className="h-4 w-4" /> Add this day to my box · {fmtEGP(suggestedDay.reduce((s, x) => s + (x.product?.price ?? 0), 0))}
          </Button>
        </div>
        <button onClick={onGoToMenu} className="mt-2 w-full text-center text-[11px] font-semibold text-emerald-700 underline-offset-2 active:underline">
          Or browse the full marketplace →
        </button>
      </section>

      {/* ---------- Recommended plan ---------- */}
      {recommendedPlan && (
        <section className="overflow-hidden rounded-3xl bg-gray-900 p-5 text-white" aria-labelledby="plan-title">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">Matched to your goal</p>
              <h2 id="plan-title" className="mt-1 text-lg font-extrabold">
                {recommendedPlan.emoji} {recommendedPlan.name} plan
              </h2>
              <p className="mt-1 text-xs text-gray-300">
                {recommendedPlan.mealsPerDay} meals/day · ≈{recommendedPlan.targetCalories.toLocaleString()} kcal · {fmtEGP(recommendedPlan.monthlyPrice)}/month
              </p>
            </div>
          </div>
          <Button
            className="mt-4 h-11 w-full gap-1.5 bg-emerald-500 text-white hover:bg-emerald-400"
            onClick={() => onSubscribe(recommendedPlan)}
          >
            <Target className="h-4 w-4" /> Subscribe to {recommendedPlan.name}
          </Button>
        </section>
      )}

      {/* ---------- Weight progress ---------- */}
      <section className="rounded-3xl border bg-white p-5 shadow-sm" aria-labelledby="weight-title">
        <div className="flex items-center justify-between">
          <h2 id="weight-title" className="flex items-center gap-1.5 text-base font-bold">
            <Scale className="h-4 w-4 text-emerald-600" /> Weight journey
          </h2>
          <button
            onClick={() => {
              setNewWeight(String(profile.weightKg))
              setWeighOpen(true)
            }}
            className="flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold text-gray-600 shadow-sm active:scale-95"
          >
            <LogIn className="h-3.5 w-3.5" /> Log weight
          </button>
        </div>
        {profile.targetWeightKg == null ? (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            <Check className="h-4 w-4 shrink-0" /> Maintaining at {profile.weightKg} kg — you&apos;re exactly where you want to be.
          </div>
        ) : (
          <>
            <div className="mt-4 flex items-end justify-between text-sm">
              <div>
                <p className="text-[11px] font-medium uppercase text-muted-foreground">Start</p>
                <p className="font-bold">{profile.startWeightKg} kg</p>
              </div>
              <div className="text-center">
                <p className="text-[11px] font-medium uppercase text-muted-foreground">Now</p>
                <p className="text-lg font-extrabold text-emerald-700">{profile.weightKg} kg</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium uppercase text-muted-foreground">Target</p>
                <p className="font-bold">{profile.targetWeightKg} kg</p>
              </div>
            </div>
            <Progress value={(progress ?? 0) * 100} className="mt-3 h-2.5" aria-label="Goal progress" />
            <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
              {profile.goal === 'lose' ? <TrendingDown className="h-3.5 w-3.5 text-emerald-600" /> : <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />}
              {progress != null && progress >= 1
                ? 'Goal reached — incredible work! 🎉'
                : `${Math.round((progress ?? 0) * 100)}% there · ${toGo?.toFixed(1)} kg to go`}
            </p>
          </>
        )}
      </section>

      {/* ---------- Weigh-in dialog ---------- */}
      <Dialog open={weighOpen} onOpenChange={setWeighOpen}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Today&apos;s weigh-in</DialogTitle>
            <DialogDescription>Log your weight to track progress toward {profile.targetWeightKg ?? profile.weightKg} kg.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="weigh-input">Current weight (kg)</Label>
            <Input
              id="weigh-input"
              type="number"
              inputMode="decimal"
              step="0.1"
              min="30"
              max="250"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button onClick={handleLogWeight} disabled={savingWeight} className="w-full">
              {savingWeight ? 'Saving…' : 'Save weigh-in'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
