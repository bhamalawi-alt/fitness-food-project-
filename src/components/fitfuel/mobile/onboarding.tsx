'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, Beef, Calculator, Check, Droplets, Flame, Leaf, Ruler, Sparkles, Target, TrendingDown,
  TrendingUp, UtensilsCrossed, Wheat, Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ACTIVITY_LEVELS, GOALS, buildMealPlan, calculateCalories, type ActivityLevel, type Gender, type Goal } from '@/lib/calories'
import { useProfile, type ProfileDraft } from '@/lib/profile-store'
import { fmtEGP } from '@/lib/api'
import type { Product, SubscriptionPlanDTO } from '@/lib/types'

const TOTAL_STEPS = 5

interface OnboardingProps {
  products: Product[] | null
  plans: SubscriptionPlanDTO[] | null
}

/** Multi-step setup wizard: welcome → about you → body → goal → results. */
export function Onboarding({ products, plans }: OnboardingProps) {
  const completeOnboarding = useProfile((s) => s.completeOnboarding)
  const [step, setStep] = useState(0)
  const [form, setForm] = useState<ProfileDraft>({
    name: '',
    phone: '',
    gender: 'male',
    age: 28,
    heightCm: 172,
    weightKg: 80,
    targetWeightKg: 72,
    activity: 'light',
    goal: 'lose',
  })

  const set = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const result = useMemo(() => calculateCalories(form), [form])

  // Plan whose daily target sits closest to the client's calculated target
  const recommendedPlan = useMemo(() => {
    if (!plans || plans.length === 0) return null
    return [...plans].sort((a, b) => Math.abs(a.targetCalories - result.target) - Math.abs(b.targetCalories - result.target))[0]
  }, [plans, result.target])

  // A day of meals that matches the calculated target
  const suggestedDay = useMemo(
    () => (products && products.length > 0 ? buildMealPlan(products, result.target) : []),
    [products, result.target]
  )

  const stepValid = useMemo(() => {
    switch (step) {
      case 1:
        return form.name.trim().length >= 2 && form.age >= 14 && form.age <= 100
      case 2:
        return form.heightCm >= 130 && form.weightKg >= 35
      case 3:
        return form.goal === 'maintain' || (form.targetWeightKg != null && form.targetWeightKg >= 35 && form.targetWeightKg <= 200)
      default:
        return true
    }
  }, [step, form])

  const next = () => setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1))
  const back = () => setStep((s) => Math.max(s - 1, 0))

  const finish = () => completeOnboarding({ ...form, targetWeightKg: form.goal === 'maintain' ? null : form.targetWeightKg })

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-emerald-50/70 via-white to-white">
      {/* ---------- Progress ---------- */}
      {step > 0 && (
        <div className="flex items-center gap-3 px-5 pt-5">
          <button
            onClick={back}
            className="flex h-9 w-9 items-center justify-center rounded-full border bg-white text-gray-600 shadow-sm active:scale-95"
            aria-label="Previous step"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex flex-1 gap-1.5" aria-label={`Step ${step} of ${TOTAL_STEPS - 1}`}>
            {Array.from({ length: TOTAL_STEPS - 1 }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors ${i < step ? 'bg-emerald-600' : 'bg-emerald-100'}`}
              />
            ))}
          </div>
          <span className="text-xs font-semibold text-emerald-700">
            {step}/{TOTAL_STEPS - 1}
          </span>
        </div>
      )}

      {/* ---------- Steps ---------- */}
      <div className="flex-1 overflow-y-auto px-5 pb-6 pt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22 }}
          >
            {/* ===== STEP 0 — WELCOME ===== */}
            {step === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-6 py-8 text-center">
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  className="flex h-24 w-24 items-center justify-center rounded-3xl bg-emerald-600 shadow-xl shadow-emerald-200"
                >
                  <Leaf className="h-12 w-12 text-white" />
                </motion.div>
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight">
                    Fit<span className="text-emerald-600">Fuel</span>
                  </h1>
                  <p className="mt-2 text-lg font-semibold text-gray-700">Your personal nutrition coach</p>
                </div>
                <ul className="w-full space-y-3 text-left">
                  {[
                    { icon: Ruler, title: 'Tell us about you', text: 'Height, weight, age and lifestyle — 60 seconds.' },
                    { icon: Target, title: 'Set your target', text: 'Lose, maintain or gain — we do the math.' },
                    { icon: UtensilsCrossed, title: 'Get your meals', text: 'Daily meal suggestions that fit your calories.' },
                  ].map((f) => (
                    <li key={f.title} className="flex items-start gap-3 rounded-2xl border bg-white p-3.5 shadow-sm">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <f.icon className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold">{f.title}</p>
                        <p className="text-xs text-muted-foreground">{f.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* ===== STEP 1 — ABOUT YOU ===== */}
            {step === 1 && (
              <div className="space-y-5">
                <header>
                  <h2 className="text-2xl font-extrabold tracking-tight">About you</h2>
                  <p className="mt-1 text-sm text-muted-foreground">We use this to calculate your calories — it stays on your phone.</p>
                </header>
                <div className="space-y-1.5">
                  <Label htmlFor="ob-name">Your name *</Label>
                  <Input
                    id="ob-name"
                    value={form.name}
                    onChange={(e) => set('name', e.target.value)}
                    placeholder="e.g. Ahmed Ali"
                    autoComplete="name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ob-phone">Phone (optional)</Label>
                  <Input
                    id="ob-phone"
                    value={form.phone}
                    onChange={(e) => set('phone', e.target.value)}
                    placeholder="01xxxxxxxxx"
                    inputMode="tel"
                    autoComplete="tel"
                  />
                  <p className="text-xs text-muted-foreground">Prefills checkout later — saves you typing.</p>
                </div>
                <div className="space-y-2">
                  <Label>Gender</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {(['male', 'female'] as Gender[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => set('gender', g)}
                        className={`rounded-2xl border-2 p-4 text-left transition-all active:scale-[0.98] ${
                          form.gender === g ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200 bg-white'
                        }`}
                        aria-pressed={form.gender === g}
                      >
                        <span className="text-2xl">{g === 'male' ? '👨' : '👩'}</span>
                        <p className="mt-1 text-sm font-bold capitalize">{g}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Age — {form.age} years</Label>
                  <Slider
                    value={[form.age]}
                    onValueChange={([v]) => set('age', v)}
                    min={14}
                    max={90}
                    step={1}
                    aria-label="Age"
                  />
                </div>
              </div>
            )}

            {/* ===== STEP 2 — BODY ===== */}
            {step === 2 && (
              <div className="space-y-6">
                <header>
                  <h2 className="text-2xl font-extrabold tracking-tight">Your body</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Slide to set — values update live.</p>
                </header>
                <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2 text-sm font-semibold">
                      <Ruler className="h-4 w-4 text-emerald-600" /> Height
                    </Label>
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-bold text-emerald-700">{form.heightCm} cm</span>
                  </div>
                  <Slider value={[form.heightCm]} onValueChange={([v]) => set('heightCm', v)} min={130} max={215} step={1} aria-label="Height in centimetres" />
                </div>
                <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2 text-sm font-semibold">
                      <Zap className="h-4 w-4 text-emerald-600" /> Weight
                    </Label>
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-bold text-emerald-700">{form.weightKg} kg</span>
                  </div>
                  <Slider value={[form.weightKg]} onValueChange={([v]) => set('weightKg', v)} min={35} max={180} step={0.5} aria-label="Weight in kilograms" />
                </div>
                <div className="space-y-2">
                  <Label>How active are you?</Label>
                  <div className="space-y-2">
                    {ACTIVITY_LEVELS.map((a) => (
                      <button
                        key={a.value}
                        type="button"
                        onClick={() => set('activity', a.value as ActivityLevel)}
                        className={`flex w-full items-center justify-between rounded-2xl border-2 p-3.5 text-left transition-all active:scale-[0.99] ${
                          form.activity === a.value ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200 bg-white'
                        }`}
                        aria-pressed={form.activity === a.value}
                      >
                        <div>
                          <p className="text-sm font-bold">{a.label}</p>
                          <p className="text-xs text-muted-foreground">{a.hint}</p>
                        </div>
                        {form.activity === a.value && <Check className="h-5 w-5 text-emerald-600" />}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl bg-gray-50 p-4 text-center text-sm text-muted-foreground">
                  BMI <span className={`font-bold ${result.bmiColor}`}>{result.bmi} · {result.bmiCategory}</span>
                </div>
              </div>
            )}

            {/* ===== STEP 3 — GOAL ===== */}
            {step === 3 && (
              <div className="space-y-5">
                <header>
                  <h2 className="text-2xl font-extrabold tracking-tight">Your goal</h2>
                  <p className="mt-1 text-sm text-muted-foreground">What would you like to achieve?</p>
                </header>
                <div className="space-y-2">
                  {GOALS.map((g) => (
                    <button
                      key={g.value}
                      type="button"
                      onClick={() => set('goal', g.value as Goal)}
                      className={`flex w-full items-center justify-between rounded-2xl border-2 p-4 text-left transition-all active:scale-[0.99] ${
                        form.goal === g.value ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200 bg-white'
                      }`}
                      aria-pressed={form.goal === g.value}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                          {g.value === 'lose' ? <TrendingDown className="h-5 w-5" /> : g.value === 'gain' ? <TrendingUp className="h-5 w-5" /> : <Check className="h-5 w-5" />}
                        </span>
                        <div>
                          <p className="text-sm font-bold">{g.label}</p>
                          <p className="text-xs text-muted-foreground">{g.hint}</p>
                        </div>
                      </div>
                      {form.goal === g.value && <Check className="h-5 w-5 text-emerald-600" />}
                    </button>
                  ))}
                </div>
                {form.goal !== 'maintain' && (
                  <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <Label className="flex items-center gap-2 text-sm font-semibold">
                        <Target className="h-4 w-4 text-emerald-600" /> Target weight
                      </Label>
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-bold text-emerald-700">{form.targetWeightKg} kg</span>
                    </div>
                    <Slider
                      value={[form.targetWeightKg ?? Math.round(form.weightKg)]}
                      onValueChange={([v]) => set('targetWeightKg', v)}
                      min={35}
                      max={180}
                      step={0.5}
                      aria-label="Target weight in kilograms"
                    />
                    <p className="text-xs text-muted-foreground">
                      {form.goal === 'lose'
                        ? `That's ${(form.weightKg - (form.targetWeightKg ?? form.weightKg)).toFixed(1)} kg to lose — about ${Math.max(1, Math.ceil((form.weightKg - (form.targetWeightKg ?? form.weightKg)) / 0.5))} weeks at a healthy pace.`
                        : `That's ${((form.targetWeightKg ?? form.weightKg) - form.weightKg).toFixed(1)} kg to gain.`}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ===== STEP 4 — RESULTS ===== */}
            {step === 4 && (
              <div className="space-y-5">
                <header>
                  <Badge variant="outline" className="mb-2 border-emerald-300 bg-emerald-50 text-emerald-700">
                    <Sparkles className="mr-1 h-3.5 w-3.5" /> Your plan is ready
                  </Badge>
                  <h2 className="text-2xl font-extrabold tracking-tight">
                    {form.name.split(' ')[0]}, here&apos;s your daily target
                  </h2>
                </header>

                {/* Calorie card */}
                <div className="rounded-3xl bg-emerald-600 p-5 text-white shadow-lg shadow-emerald-200">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-sm font-medium text-emerald-50">Daily calorie target</p>
                      <p className="text-5xl font-extrabold tracking-tight">{result.target.toLocaleString()}</p>
                      <p className="text-xs text-emerald-100">kcal / day · {result.weeklyChange}</p>
                    </div>
                    <Flame className="h-10 w-10 text-emerald-200" />
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-emerald-700/60 p-3 text-center text-xs">
                    <div>
                      <p className="flex items-center justify-center gap-1 font-bold"><Beef className="h-3.5 w-3.5" /> {result.macros.protein}g</p>
                      <p className="text-emerald-100">protein</p>
                    </div>
                    <div>
                      <p className="flex items-center justify-center gap-1 font-bold"><Wheat className="h-3.5 w-3.5" /> {result.macros.carbs}g</p>
                      <p className="text-emerald-100">carbs</p>
                    </div>
                    <div>
                      <p className="flex items-center justify-center gap-1 font-bold"><Droplets className="h-3.5 w-3.5" /> {result.macros.fat}g</p>
                      <p className="text-emerald-100">fat</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl border bg-white p-2.5">
                    <p className="font-bold">{result.bmi}</p>
                    <p className="text-muted-foreground">BMI · {result.bmiCategory}</p>
                  </div>
                  <div className="rounded-xl border bg-white p-2.5">
                    <p className="font-bold">{result.bmr.toLocaleString()}</p>
                    <p className="text-muted-foreground">BMR kcal</p>
                  </div>
                  <div className="rounded-xl border bg-white p-2.5">
                    <p className="font-bold">{result.tdee.toLocaleString()}</p>
                    <p className="text-muted-foreground">maintenance kcal</p>
                  </div>
                </div>

                {/* Recommended plan */}
                {recommendedPlan && (
                  <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-lime-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Recommended plan for you</p>
                    <div className="mt-2 flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">{recommendedPlan.emoji}</span>
                      <div className="flex-1">
                        <p className="font-bold">{recommendedPlan.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {recommendedPlan.mealsPerDay} meals/day · ≈{recommendedPlan.targetCalories.toLocaleString()} kcal · {fmtEGP(recommendedPlan.monthlyPrice)}/mo
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Suggested day */}
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-bold">
                    <UtensilsCrossed className="h-4 w-4 text-emerald-600" /> A day that fits your target
                  </p>
                  {products == null ? (
                    <div className="space-y-2">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-14 w-full" />
                      ))}
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {suggestedDay.map((slot) => (
                        <li key={slot.slot} className="flex items-center gap-3 rounded-2xl border bg-white p-3 shadow-sm">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 to-lime-50 text-xl">{slot.product?.emoji ?? '🍽️'}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">{slot.slot}</p>
                            <p className="truncate text-sm font-semibold">{slot.product?.name ?? '—'}</p>
                          </div>
                          <span className="text-xs font-bold text-gray-500">{slot.product?.calories ?? 0} kcal</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ---------- Bottom CTA ---------- */}
      <div className="border-t bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {step === 0 ? (
          <Button className="h-12 w-full gap-2 text-base" size="lg" onClick={next}>
            Get started <ArrowRight className="h-5 w-5" />
          </Button>
        ) : step < TOTAL_STEPS - 1 ? (
          <Button className="h-12 w-full text-base" size="lg" onClick={next} disabled={!stepValid}>
            Continue
          </Button>
        ) : (
          <Button className="h-12 w-full gap-2 text-base" size="lg" onClick={finish}>
            <Calculator className="h-5 w-5" /> Start my journey
          </Button>
        )}
        {step === 0 && (
          <p className="mt-2 text-center text-[11px] text-muted-foreground">Takes about a minute · no account needed</p>
        )}
      </div>
    </div>
  )
}
