'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Beef, Droplets, Flame, Leaf, LogIn, LogOut, Pencil, RotateCcw, Ruler, Save, Scale, Target, Wheat, Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { ACTIVITY_LEVELS, GOALS, calculateCalories } from '@/lib/calories'
import { goalProgress, useProfile, type UserProfile } from '@/lib/profile-store'
import { fmtDate } from '@/lib/api'

interface ProfileScreenProps {
  profile: UserProfile
  /** leave the app demo and return to the website */
  onExit: () => void
}

/** Profile & settings — identity, live-recalculating metrics, goal and weight history. */
export function ProfileScreen({ profile, onExit }: ProfileScreenProps) {
  const updateProfile = useProfile((s) => s.updateProfile)
  const resetProfile = useProfile((s) => s.resetProfile)
  const logWeight = useProfile((s) => s.logWeight)
  const { toast } = useToast()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(profile)
  const [weighOpen, setWeighOpen] = useState(false)
  const [newWeight, setNewWeight] = useState(String(profile.weightKg))

  const result = useMemo(() => calculateCalories(draft), [draft])
  const savedResult = useMemo(() => calculateCalories(profile), [profile])
  const progress = goalProgress(profile)
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile)

  const set = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const save = () => {
    updateProfile({
      name: draft.name,
      phone: draft.phone,
      gender: draft.gender,
      age: draft.age,
      heightCm: draft.heightCm,
      weightKg: draft.weightKg,
      targetWeightKg: draft.goal === 'maintain' ? null : draft.targetWeightKg,
      activity: draft.activity,
      goal: draft.goal,
    })
    setEditing(false)
  }

  const dirtyTarget = Math.abs(result.target - savedResult.target)

  return (
    <div className="px-4 pb-8 pt-5">
      {/* ---------- Identity ---------- */}
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-2xl font-extrabold text-white shadow-lg shadow-emerald-200">
          {profile.name.trim().charAt(0).toUpperCase() || 'F'}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-extrabold tracking-tight">{profile.name}</h1>
          <p className="truncate text-sm text-muted-foreground">{profile.phone || 'No phone saved'}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            FitFuel member since {fmtDate(profile.onboardedAt)}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="h-9 w-9 shrink-0 rounded-full p-0"
          onClick={() => {
            setDraft(profile)
            setEditing((e) => !e)
          }}
          aria-label={editing ? 'Close editing' : 'Edit profile'}
        >
          {editing ? <RotateCcw className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
        </Button>
      </div>

      {/* ---------- Stats ---------- */}
      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-2xl border bg-white p-3 text-center shadow-sm">
          <p className={`text-lg font-extrabold ${savedResult.bmiColor}`}>{savedResult.bmi}</p>
          <p className="text-[10px] font-medium text-muted-foreground">BMI · {savedResult.bmiCategory}</p>
        </div>
        <div className="rounded-2xl border bg-white p-3 text-center shadow-sm">
          <p className="text-lg font-extrabold text-emerald-700">{savedResult.target.toLocaleString()}</p>
          <p className="text-[10px] font-medium text-muted-foreground">kcal target</p>
        </div>
        <div className="rounded-2xl border bg-white p-3 text-center shadow-sm">
          <p className="text-lg font-extrabold text-emerald-700">{savedResult.macros.protein}g</p>
          <p className="text-[10px] font-medium text-muted-foreground">protein/day</p>
        </div>
      </div>

      {/* ---------- Editable metrics ---------- */}
      {editing ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-4 rounded-3xl border-2 border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-sm font-bold text-emerald-800">Adjust your metrics — targets update live</p>

          <div className="space-y-3 rounded-2xl border bg-white p-3.5">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2 text-sm font-semibold"><Ruler className="h-4 w-4 text-emerald-600" /> Height</Label>
              <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-sm font-bold text-emerald-700">{draft.heightCm} cm</span>
            </div>
            <Slider value={[draft.heightCm]} onValueChange={([v]) => set('heightCm', v)} min={130} max={215} step={1} aria-label="Height" />
          </div>

          <div className="space-y-3 rounded-2xl border bg-white p-3.5">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2 text-sm font-semibold"><Zap className="h-4 w-4 text-emerald-600" /> Current weight</Label>
              <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-sm font-bold text-emerald-700">{draft.weightKg} kg</span>
            </div>
            <Slider value={[draft.weightKg]} onValueChange={([v]) => set('weightKg', v)} min={35} max={180} step={0.5} aria-label="Current weight" />
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold">Age</Label>
            <Input
              type="number" min={14} max={90} value={draft.age}
              onChange={(e) => set('age', Number(e.target.value))}
              aria-label="Age"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold">Activity level</Label>
            <div className="grid grid-cols-1 gap-1.5">
              {ACTIVITY_LEVELS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => set('activity', a.value)}
                  className={`flex items-center justify-between rounded-xl border-2 px-3.5 py-2.5 text-left text-sm ${draft.activity === a.value ? 'border-emerald-600 bg-white font-semibold' : 'border-transparent bg-white/70'}`}
                  aria-pressed={draft.activity === a.value}
                >
                  <span>{a.label}<span className="block text-xs font-normal text-muted-foreground">{a.hint}</span></span>
                  {draft.activity === a.value && <Badge className="bg-emerald-600 hover:bg-emerald-600">Selected</Badge>}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold">Goal</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {GOALS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => set('goal', g.value)}
                  className={`rounded-xl border-2 p-2.5 text-center text-xs font-semibold ${draft.goal === g.value ? 'border-emerald-600 bg-white text-emerald-700' : 'border-transparent bg-white/70 text-gray-600'}`}
                  aria-pressed={draft.goal === g.value}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {draft.goal !== 'maintain' && (
            <div className="space-y-3 rounded-2xl border bg-white p-3.5">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2 text-sm font-semibold"><Target className="h-4 w-4 text-emerald-600" /> Target weight</Label>
                <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-sm font-bold text-emerald-700">{draft.targetWeightKg ?? draft.weightKg} kg</span>
              </div>
              <Slider
                value={[draft.targetWeightKg ?? Math.round(draft.weightKg)]}
                onValueChange={([v]) => set('targetWeightKg', v)}
                min={35} max={180} step={0.5}
                aria-label="Target weight"
              />
            </div>
          )}

          {/* Live preview */}
          <div className="rounded-2xl bg-emerald-600 p-4 text-white">
            <p className="text-xs font-medium text-emerald-100">New daily target</p>
            <div className="mt-0.5 flex items-end gap-2">
              <span className="text-3xl font-extrabold">{result.target.toLocaleString()}</span>
              <span className="pb-1 text-xs text-emerald-100">kcal {dirtyTarget > 0 && `(${dirtyTarget > 0 && result.target > savedResult.target ? '+' : '−'}${Math.round(dirtyTarget)} vs now)`}</span>
            </div>
            <p className="mt-1 text-[11px] text-emerald-100">
              {result.macros.protein}g protein · {result.macros.carbs}g carbs · {result.macros.fat}g fat · {result.weeklyChange}
            </p>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => { setDraft(profile); setEditing(false) }}>Cancel</Button>
            <Button className="flex-1 gap-1.5" onClick={save} disabled={!dirty}><Save className="h-4 w-4" /> Save changes</Button>
          </div>
        </motion.div>
      ) : (
        <>
          {/* ---------- Current plan summary ---------- */}
          <div className="mt-5 rounded-3xl border bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-1.5 text-sm font-bold"><Flame className="h-4 w-4 text-emerald-600" /> Your daily targets</h2>
            <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
              <div className="rounded-xl bg-emerald-50 p-2">
                <p className="text-sm font-extrabold text-emerald-800">{savedResult.target.toLocaleString()}</p>
                <p className="text-emerald-700">kcal</p>
              </div>
              <div className="rounded-xl bg-red-50 p-2">
                <p className="flex items-center justify-center gap-1 text-sm font-extrabold text-red-700"><Beef className="h-3 w-3" /> {savedResult.macros.protein}g</p>
                <p className="text-red-600/80">protein</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-2">
                <p className="flex items-center justify-center gap-1 text-sm font-extrabold text-amber-700"><Wheat className="h-3 w-3" /> {savedResult.macros.carbs}g</p>
                <p className="text-amber-600/80">carbs</p>
              </div>
              <div className="rounded-xl bg-sky-50 p-2">
                <p className="flex items-center justify-center gap-1 text-sm font-extrabold text-sky-700"><Droplets className="h-3 w-3" /> {savedResult.macros.fat}g</p>
                <p className="text-sky-600/80">fat</p>
              </div>
            </div>
            <Separator className="my-3" />
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between"><dt className="text-muted-foreground">Goal</dt><dd className="font-semibold">{GOALS.find((g) => g.value === profile.goal)?.label}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Activity</dt><dd className="font-semibold">{ACTIVITY_LEVELS.find((a) => a.value === profile.activity)?.label}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Height / age</dt><dd className="font-semibold">{profile.heightCm} cm · {profile.age} yrs</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Maintenance (TDEE)</dt><dd className="font-semibold">{savedResult.tdee.toLocaleString()} kcal</dd></div>
            </dl>
          </div>

          {/* ---------- Weight history ---------- */}
          <div className="mt-4 rounded-3xl border bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-bold"><Scale className="h-4 w-4 text-emerald-600" /> Weigh-ins</h2>
              <button
                onClick={() => {
                  setNewWeight(String(profile.weightKg))
                  setWeighOpen(true)
                }}
                className="flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold text-gray-600 shadow-sm active:scale-95"
              >
                <LogIn className="h-3 w-3" /> Log weight
              </button>
            </div>
            {profile.targetWeightKg != null && (
              <p className="mt-1 text-xs text-muted-foreground">
                {progress != null && progress >= 1 ? 'Goal reached 🎉' : `${Math.round((progress ?? 0) * 100)}% toward ${profile.targetWeightKg} kg`}
              </p>
            )}
            <ul className="mt-3 space-y-1.5">
              {[...profile.weightLog].reverse().slice(0, 7).map((entry, i, arr) => {
                const prev = arr[i + 1]
                const delta = prev ? entry.weightKg - prev.weightKg : 0
                return (
                  <li key={entry.date} className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 text-xs">
                    <span className="text-muted-foreground">{fmtDate(entry.date)}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-bold">{entry.weightKg} kg</span>
                      {prev && delta !== 0 && (
                        <span className={`font-semibold ${delta < 0 === (profile.goal === 'lose') ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {delta > 0 ? '+' : ''}{delta.toFixed(1)}
                        </span>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        </>
      )}

      {/* ---------- Settings ---------- */}
      <div className="mt-5 space-y-2">
        <Button
          variant="outline"
          className="h-11 w-full justify-start gap-2 text-gray-700"
          onClick={() => { if (confirm('Restart setup? Your profile and weight history will be cleared.')) resetProfile() }}
        >
          <RotateCcw className="h-4 w-4 text-gray-500" /> Redo setup questions
        </Button>
        <Button
          variant="outline"
          className="h-11 w-full justify-start gap-2 text-gray-700"
          onClick={onExit}
        >
          <LogOut className="h-4 w-4 text-gray-500" /> Exit to website
        </Button>
      </div>

      <p className="mt-6 flex items-center justify-center gap-1 text-center text-[11px] text-muted-foreground">
        <Leaf className="h-3 w-3 text-emerald-600" /> FitFuel app v1.0 · prices in EGP
      </p>

      {/* ---------- Weigh-in dialog ---------- */}
      <Dialog open={weighOpen} onOpenChange={setWeighOpen}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Today&apos;s weigh-in</DialogTitle>
            <DialogDescription>
              Log your weight to track progress{profile.targetWeightKg != null ? ` toward ${profile.targetWeightKg} kg` : ''}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="pf-weigh">Current weight (kg)</Label>
            <Input
              id="pf-weigh"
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
            <Button
              className="w-full"
              onClick={() => {
                const w = Number.parseFloat(newWeight)
                if (!Number.isFinite(w) || w < 30 || w > 250) {
                  toast({ title: 'Enter a valid weight', description: 'Between 30 and 250 kg.', variant: 'destructive' })
                  return
                }
                logWeight(w)
                setWeighOpen(false)
                toast({ title: 'Weight logged', description: `${w} kg — keep it up! 💪`, duration: 2000 })
              }}
            >
              Save weigh-in
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
