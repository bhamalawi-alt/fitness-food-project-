'use client'

import { motion } from 'framer-motion'
import { Check, Sparkles, UtensilsCrossed } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { PlanSubscribeFlow } from '@/components/fitfuel/plan-subscribe-flow'
import { fmtEGP } from '@/lib/api'
import type { SubscriptionPlanDTO } from '@/lib/types'

interface PlansScreenProps {
  plans: SubscriptionPlanDTO[] | null
  /** currently open subscribe flow (null → show plan list) */
  subscribing: SubscriptionPlanDTO | null
  onSubscribe: (plan: SubscriptionPlanDTO) => void
  onCloseSubscribe: () => void
}

/** Mobile plans listing; picking one opens the shared subscribe flow in app mode. */
export function PlansScreen({ plans, subscribing, onSubscribe, onCloseSubscribe }: PlansScreenProps) {
  if (subscribing) {
    return <PlanSubscribeFlow plan={subscribing} onExit={onCloseSubscribe} inApp />
  }

  return (
    <div className="px-4 pb-6 pt-5">
      <h1 className="text-xl font-extrabold tracking-tight">Subscription plans</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Pick a plan, choose exactly your meals, delivered fresh all month.
      </p>

      {!plans ? (
        <div className="mt-5 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-3xl" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Plans are coming soon.</p>
      ) : (
        <div className="mt-5 space-y-4">
          {plans.map((p, idx) => {
            const popular = idx === 1
            const features = p.features.split('|').map((f) => f.trim()).filter(Boolean)
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
              >
                <div
                  className={`relative rounded-3xl border-2 bg-white p-5 shadow-sm ${
                    popular ? 'border-emerald-500 shadow-emerald-100' : 'border-gray-100'
                  }`}
                >
                  {popular && (
                    <Badge className="absolute -top-3 left-5 gap-1 bg-emerald-600 hover:bg-emerald-600">
                      <Sparkles className="h-3 w-3" /> Most popular
                    </Badge>
                  )}
                  <div className="flex items-start gap-3">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-lime-50 text-3xl">
                      {p.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-extrabold leading-tight">{p.name}</h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{p.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-extrabold text-emerald-700">{fmtEGP(p.monthlyPrice)}</p>
                      <p className="text-[10px] text-muted-foreground">per month</p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-gray-50 py-2">
                      <p className="text-base font-extrabold">{p.mealsPerDay}</p>
                      <p className="text-muted-foreground">meals/day</p>
                    </div>
                    <div className="rounded-xl bg-gray-50 py-2">
                      <p className="text-base font-extrabold">{p.daysPerMonth >= 30 ? '30' : p.daysPerMonth}</p>
                      <p className="text-muted-foreground">{p.daysPerMonth >= 30 ? 'days/month' : 'Sun–Thu'}</p>
                    </div>
                    <div className="rounded-xl bg-gray-50 py-2">
                      <p className="text-base font-extrabold">{p.targetCalories.toLocaleString()}</p>
                      <p className="text-muted-foreground">kcal/day</p>
                    </div>
                  </div>

                  {features.length > 0 && (
                    <ul className="mt-4 space-y-1.5">
                      {features.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-xs">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <Button className="mt-4 h-12 w-full gap-2" size="lg" onClick={() => onSubscribe(p)}>
                    <UtensilsCrossed className="h-4 w-4" /> Choose your {p.mealsPerDay} meals
                  </Button>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
