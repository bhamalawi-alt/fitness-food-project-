'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Activity, Calculator, Flame, RefreshCw, Repeat, ShoppingBag, Sparkles, TrendingDown, TrendingUp, Minus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { useCart } from '@/lib/store'
import type { Product } from '@/lib/types'
import { fetchJSON, fmtEGP } from '@/lib/api'
import {
  ACTIVITY_LEVELS, GOALS, buildMealPlan, calculateCalories,
  type ActivityLevel, type CalcResult, type Gender, type Goal,
} from '@/lib/calories'

const DEFAULTS = {
  gender: 'male' as Gender,
  age: '28',
  heightCm: '175',
  weightKg: '80',
  activity: 'moderate' as ActivityLevel,
  goal: 'lose' as Goal,
}

export function CalorieCalculator({ onOrderPlaced, goToPlans }: { onOrderPlaced: () => void; goToPlans: () => void }) {
  const [gender, setGender] = useState<Gender>(DEFAULTS.gender)
  const [age, setAge] = useState(DEFAULTS.age)
  const [heightCm, setHeightCm] = useState(DEFAULTS.heightCm)
  const [weightKg, setWeightKg] = useState(DEFAULTS.weightKg)
  const [activity, setActivity] = useState<ActivityLevel>(DEFAULTS.activity)
  const [goal, setGoal] = useState<Goal>(DEFAULTS.goal)
  const [result, setResult] = useState<CalcResult | null>(null)
  const [products, setProducts] = useState<Product[] | null>(null)
  const [shuffleKey, setShuffleKey] = useState(0)
  const addMany = useCart((s) => s.addMany)
  const { toast } = useToast()

  useEffect(() => {
    fetchJSON<Product[]>('/api/products').then(setProducts).catch(() => setProducts([]))
  }, [])

  const input = useMemo(
    () => ({
      gender,
      age: Number(age) || 0,
      heightCm: Number(heightCm) || 0,
      weightKg: Number(weightKg) || 0,
      activity,
      goal,
    }),
    [gender, age, heightCm, weightKg, activity, goal]
  )

  const handleCalculate = () => {
    if (input.age < 10 || input.age > 100) return toast({ title: 'Enter a valid age (10–100)', variant: 'destructive' })
    if (input.heightCm < 100 || input.heightCm > 250) return toast({ title: 'Enter a valid height (100–250 cm)', variant: 'destructive' })
    if (input.weightKg < 30 || input.weightKg > 300) return toast({ title: 'Enter a valid weight (30–300 kg)', variant: 'destructive' })
    setResult(calculateCalories(input))
    setShuffleKey((k) => k + 1)
  }

  const plan = useMemo(() => {
    if (!result || !products || products.length === 0) return null
    return buildMealPlan(products, result.target, 0.12)
  }, [result, products, shuffleKey])

  const planProducts = plan?.map((s) => s.product).filter((p): p is Product => !!p) ?? []
  const planTotal = planProducts.reduce((s, p) => s + p.calories, 0)
  const planPrice = planProducts.reduce((s, p) => s + p.price, 0)
  const planDiff = result ? planTotal - result.target : 0

  const addPlanToCart = () => {
    if (planProducts.length === 0) return
    addMany(planProducts)
    toast({
      title: '🌟 Day plan added to your box',
      description: `${planProducts.length} meals · ${planTotal.toLocaleString()} kcal · ${fmtEGP(planPrice)}`,
    })
    onOrderPlaced()
  }

  const macroMax = result ? Math.max(result.macros.protein, result.macros.carbs, result.macros.fat) : 1

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="text-center">
        <Badge variant="outline" className="mb-3 border-emerald-300 bg-emerald-50 text-emerald-700">
          <Sparkles className="mr-1 h-3.5 w-3.5" /> Free tool
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Calorie & Macro Calculator</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Based on the Mifflin–St Jeor equation — the standard used by nutritionists. Get your daily calorie
          target and a matching meal plan from our menu.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {/* ---------- Form ---------- */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calculator className="h-5 w-5 text-emerald-600" /> Your details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <Label>Gender</Label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(['male', 'female'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGender(g)}
                    className={`rounded-lg border px-4 py-2.5 text-sm font-medium capitalize transition-colors ${
                      gender === g ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-gray-200 hover:border-emerald-300'
                    }`}
                  >
                    {g === 'male' ? '♂ Male' : '♀ Female'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cal-age">Age</Label>
                <Input id="cal-age" type="number" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} min={10} max={100} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cal-height">Height (cm)</Label>
                <Input id="cal-height" type="number" inputMode="numeric" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} min={100} max={250} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cal-weight">Weight (kg)</Label>
                <Input id="cal-weight" type="number" inputMode="numeric" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} min={30} max={300} />
              </div>
            </div>

            <div>
              <Label>Activity level</Label>
              <div className="mt-2 space-y-2">
                {ACTIVITY_LEVELS.map((a) => (
                  <button
                    key={a.value}
                    onClick={() => setActivity(a.value)}
                    className={`flex w-full items-center justify-between rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${
                      activity === a.value ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200 hover:border-emerald-300'
                    }`}
                  >
                    <span>
                      <span className="font-medium">{a.label}</span>
                      <span className="block text-xs text-muted-foreground">{a.hint}</span>
                    </span>
                    {activity === a.value && <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-label="selected" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Your goal</Label>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {GOALS.map((g) => {
                  const Icon = g.value === 'lose' ? TrendingDown : g.value === 'gain' ? TrendingUp : Minus
                  return (
                    <button
                      key={g.value}
                      onClick={() => setGoal(g.value)}
                      className={`rounded-lg border p-3 text-left text-sm transition-colors ${
                        goal === g.value ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200 hover:border-emerald-300'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${goal === g.value ? 'text-emerald-600' : 'text-gray-400'}`} />
                      <span className="mt-1.5 block font-medium">{g.label}</span>
                      <span className="block text-xs text-muted-foreground">{g.hint}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <Button className="w-full gap-2" size="lg" onClick={handleCalculate}>
              <Calculator className="h-4 w-4" /> Calculate my daily target
            </Button>
          </CardContent>
        </Card>

        {/* ---------- Results ---------- */}
        <div className="space-y-6">
          {!result ? (
            <Card className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 border-dashed text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-3xl">🎯</div>
              <h3 className="font-semibold">Your results will appear here</h3>
              <p className="max-w-xs text-sm text-muted-foreground">
                Fill in your details and hit calculate — we&apos;ll show your BMR, daily target, macros and a matching meal plan.
              </p>
            </Card>
          ) : (
            <>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-lime-50">
                  <CardContent className="p-6">
                    <p className="text-sm font-medium text-emerald-700">Your daily calorie target</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-5xl font-extrabold tracking-tight text-gray-900">{result.target.toLocaleString()}</span>
                      <span className="text-lg text-muted-foreground">kcal / day</span>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Activity className="h-4 w-4" />
                  BMR {result.bmr.toLocaleString()} kcal · Maintenance {result.tdee.toLocaleString()} kcal · BMI {result.bmi} ({result.bmiCategory})
                    </p>
                    <div className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${
                      goal === 'lose' ? 'bg-orange-100 text-orange-700' : goal === 'gain' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {goal === 'lose' ? <TrendingDown className="h-4 w-4" /> : goal === 'gain' ? <TrendingUp className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
                      {result.weeklyChange}
                    </div>

                    <div className="mt-6 space-y-3">
                      <p className="text-sm font-semibold">Recommended daily macros</p>
                      {[
                        { label: 'Protein', grams: result.macros.protein, cls: 'bg-red-500', chip: 'bg-red-50 text-red-700' },
                        { label: 'Carbs', grams: result.macros.carbs, cls: 'bg-amber-500', chip: 'bg-amber-50 text-amber-700' },
                        { label: 'Fat', grams: result.macros.fat, cls: 'bg-sky-500', chip: 'bg-sky-50 text-sky-700' },
                      ].map((m) => (
                        <div key={m.label} className="flex items-center gap-3">
                          <span className={`w-16 rounded-full px-2 py-0.5 text-center text-xs font-semibold ${m.chip}`}>{m.label}</span>
                          <Progress value={(m.grams / macroMax) * 100} className="h-2.5 flex-1 [&>div]:bg-emerald-500" />
                          <span className="w-16 text-right text-sm font-semibold">{m.grams}g</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* ---------- Suggested plan ---------- */}
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Flame className="h-5 w-5 text-emerald-600" /> Menu plan for your target
                  </CardTitle>
                  <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={() => setShuffleKey((k) => k + 1)}>
                    <RefreshCw className="h-4 w-4" /> Shuffle
                  </Button>
                </CardHeader>
                <CardContent>
                  {!products ? (
                    <div className="space-y-2">
                      {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
                    </div>
                  ) : !plan || planProducts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No plan available right now.</p>
                  ) : (
                    <>
                      <ul className="space-y-2">
                        {plan.map((slot) => (
                          <li key={slot.slot} className="flex items-center gap-3 rounded-lg border p-3">
                            <span className="w-20 shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{slot.slot}</span>
                            <span className="text-2xl">{slot.product?.emoji ?? '—'}</span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">{slot.product?.name ?? 'No match'}</p>
                              <p className="text-xs text-muted-foreground">
                                {slot.product ? `${slot.product.calories} kcal · ${slot.product.protein}g protein · ${fmtEGP(slot.product.price)}` : ''}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 flex flex-col gap-3 rounded-lg bg-gray-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-sm">
                          <p className="font-semibold">
                            Day total: {planTotal.toLocaleString()} kcal{' '}
                            <span className={`font-normal ${Math.abs(planDiff) <= 120 ? 'text-emerald-600' : 'text-orange-600'}`}>
                              ({planDiff >= 0 ? '+' : ''}{planDiff} vs target)
                            </span>
                          </p>
                          <p className="text-muted-foreground">Plan price: {fmtEGP(planPrice)}</p>
                        </div>
                        <Button className="gap-2" onClick={addPlanToCart}>
                          <ShoppingBag className="h-4 w-4" /> Add day plan to box
                        </Button>
                      </div>
                      <button
                        onClick={goToPlans}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-emerald-300 bg-emerald-50/50 p-3 text-sm font-medium text-emerald-800 transition-colors hover:bg-emerald-50"
                      >
                        <Repeat className="h-4 w-4" /> Want this every day? Check our monthly plans →
                      </button>
                    </>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
