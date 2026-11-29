'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarCheck, House, Leaf, ShoppingBag, User, UtensilsCrossed, X,
} from 'lucide-react'
import { useCart } from '@/lib/store'
import { fetchJSON } from '@/lib/api'
import { useProfile } from '@/lib/profile-store'
import type { Product, SubscriptionPlanDTO } from '@/lib/types'
import { Onboarding } from './onboarding'
import { HomeScreen } from './home-screen'
import { MenuScreen } from './menu-screen'
import { PlansScreen } from './plans-screen'
import { CartScreen } from './cart-screen'
import { ProfileScreen } from './profile-screen'

type Tab = 'home' | 'menu' | 'plans' | 'box' | 'profile'

const TABS: { value: Tab; label: string; icon: typeof House }[] = [
  { value: 'home', label: 'Home', icon: House },
  { value: 'menu', label: 'Market', icon: UtensilsCrossed },
  { value: 'plans', label: 'Plans', icon: CalendarCheck },
  { value: 'box', label: 'Box', icon: ShoppingBag },
  { value: 'profile', label: 'Profile', icon: User },
]

const emptySubscribe = () => () => {}

interface MobileAppShellProps {
  /** leave the app and go back to the website */
  onExit: () => void
}

/**
 * The FitFuel mobile app: onboarding on first launch, then a 5-tab
 * native-style experience (Home / Market / Plans / Box / Profile).
 * Rendered full-screen on phones and inside a phone frame on desktop.
 */
export function MobileAppShell({ onExit }: MobileAppShellProps) {
  // Hydration-safe mounted flag (server snapshot = false, client = true)
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const profile = useProfile((s) => s.profile)
  const items = useCart((s) => s.items)

  const [tab, setTab] = useState<Tab>('home')
  const [products, setProducts] = useState<Product[] | null>(null)
  const [plans, setPlans] = useState<SubscriptionPlanDTO[] | null>(null)
  const [subscribing, setSubscribing] = useState<SubscriptionPlanDTO | null>(null)
  const mainRef = useRef<HTMLDivElement>(null)

  const count = items.reduce((s, i) => s + i.quantity, 0)

  useEffect(() => {
    fetchJSON<Product[]>('/api/products').then(setProducts).catch(() => setProducts([]))
    fetchJSON<SubscriptionPlanDTO[]>('/api/plans').then(setPlans).catch(() => setPlans([]))
  }, [])

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [tab, subscribing])

  const switchTab = (t: Tab) => {
    setSubscribing(null)
    setTab(t)
  }

  const openSubscribe = (plan: SubscriptionPlanDTO) => {
    setSubscribing(plan)
    setTab('plans')
  }

  const screenKey = subscribing ? `sub-${subscribing.id}` : tab

  return (
    <div className="min-h-[100dvh] w-full bg-gradient-to-br from-emerald-100 via-white to-lime-50 sm:flex sm:items-center sm:justify-center sm:p-6">
      {/* ---------- Phone frame (full-screen on real phones) ---------- */}
      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-white sm:h-[min(870px,94vh)] sm:max-w-[410px] sm:rounded-[2.6rem] sm:border-[10px] sm:border-gray-900 sm:shadow-2xl">
        {/* notch (desktop frame only) */}
        <div aria-hidden className="absolute left-1/2 top-0 z-40 hidden h-5 w-28 -translate-x-1/2 rounded-b-2xl bg-gray-900 sm:block" />

        {!mounted ? (
          /* ---------- Splash while hydrating ---------- */
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <motion.div
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ repeat: Infinity, duration: 1.6 }}
              className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-600 shadow-xl shadow-emerald-200"
            >
              <Leaf className="h-10 w-10 text-white" />
            </motion.div>
            <p className="text-sm font-semibold text-muted-foreground">FitFuel</p>
          </div>
        ) : !profile ? (
          /* ---------- First launch: onboarding ---------- */
          <div className="flex min-h-0 flex-1 flex-col">
            <Onboarding products={products} plans={plans} />
          </div>
        ) : (
          <>
            {/* ---------- App header ---------- */}
            <header className="flex h-12 shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4">
              <div className="flex items-center gap-1.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <Leaf className="h-4 w-4" />
                </span>
                <span className="text-sm font-extrabold tracking-tight">
                  Fit<span className="text-emerald-600">Fuel</span>
                </span>
              </div>
              <button
                onClick={onExit}
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 active:bg-gray-100"
                aria-label="Exit app to website"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            {/* ---------- Scrollable screen ---------- */}
            <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-live="polite">
              <motion.div
                key={screenKey}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="min-h-full"
              >
                {subscribing ? (
                  <PlansScreen
                    plans={plans}
                    subscribing={subscribing}
                    onSubscribe={openSubscribe}
                    onCloseSubscribe={() => setSubscribing(null)}
                  />
                ) : tab === 'home' ? (
                  <HomeScreen
                    profile={profile}
                    products={products}
                    plans={plans}
                    onSubscribe={openSubscribe}
                    onGoToMenu={() => switchTab('menu')}
                  />
                ) : tab === 'menu' ? (
                  <MenuScreen products={products} profile={profile} />
                ) : tab === 'plans' ? (
                  <PlansScreen
                    plans={plans}
                    subscribing={null}
                    onSubscribe={openSubscribe}
                    onCloseSubscribe={() => setSubscribing(null)}
                  />
                ) : tab === 'box' ? (
                  <CartScreen profile={profile} onGoToMenu={() => switchTab('menu')} />
                ) : (
                  <ProfileScreen profile={profile} onExit={onExit} />
                )}
              </motion.div>
            </main>

            {/* ---------- Bottom tab bar ---------- */}
            <nav
              className="flex shrink-0 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
              aria-label="App navigation"
            >
              {TABS.map((t) => {
                const active = !subscribing && tab === t.value
                return (
                  <button
                    key={t.value}
                    onClick={() => switchTab(t.value)}
                    className="relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 pt-1"
                    aria-current={active ? 'page' : undefined}
                    aria-label={t.label}
                  >
                    <span className="relative">
                      <t.icon className={`h-5 w-5 ${active ? 'text-emerald-600' : 'text-gray-400'}`} />
                      {t.value === 'box' && count > 0 && (
                        <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[9px] font-bold text-white">
                          {count}
                        </span>
                      )}
                    </span>
                    <span className={`text-[10px] font-semibold ${active ? 'text-emerald-600' : 'text-gray-400'}`}>
                      {t.label}
                    </span>
                    {active && <motion.span layoutId="tab-dot" className="absolute top-0 h-0.5 w-8 rounded-full bg-emerald-600" />}
                  </button>
                )
              })}
            </nav>
          </>
        )}
      </div>
    </div>
  )
}
