'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Beef, Droplets, Flame, Plus, Search, Wheat } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { useCart } from '@/lib/store'
import { CATEGORIES, type Product } from '@/lib/types'
import { fmtEGP } from '@/lib/api'
import type { UserProfile } from '@/lib/profile-store'

interface MenuScreenProps {
  products: Product[] | null
  profile: UserProfile | null
}

/** Mobile marketplace — search, category chips and compact meal rows. */
export function MenuScreen({ products, profile }: MenuScreenProps) {
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const add = useCart((s) => s.add)
  const { toast } = useToast()

  const filtered = useMemo(() => {
    if (!products) return []
    return products.filter(
      (p) =>
        (category === 'all' || p.category === category) &&
        (query.trim() === '' || p.name.toLowerCase().includes(query.trim().toLowerCase()))
    )
  }, [products, category, query])

  const handleAdd = (p: Product) => {
    add(p)
    toast({ title: `${p.emoji} ${p.name} added to your box`, description: `${p.calories} kcal · ${fmtEGP(p.price)}`, duration: 2000 })
  }

  return (
    <div className="pb-6">
      {/* ---------- Search ---------- */}
      <div className="sticky top-0 z-10 space-y-3 bg-gradient-to-b from-white via-white to-white/90 px-4 pb-3 pt-5 backdrop-blur">
        <h1 className="text-xl font-extrabold tracking-tight">Marketplace</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search meals..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 rounded-2xl border-gray-200 bg-gray-50 pl-9"
            aria-label="Search meals"
          />
        </div>
        {/* Category chips */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Meal categories">
          {[{ value: 'all', label: 'All', emoji: '🍽️' }, ...CATEGORIES].map((c) => (
            <button
              key={c.value}
              role="tab"
              aria-selected={category === c.value}
              onClick={() => setCategory(c.value)}
              className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
                category === c.value
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-gray-200 bg-white text-gray-600'
              }`}
            >
              <span aria-hidden>{c.emoji}</span> {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- List ---------- */}
      <div className="px-4">
        {products == null ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <p className="text-4xl">🍽️</p>
            <p className="mt-3 font-medium">No meals match your search.</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => { setQuery(''); setCategory('all') }}>
              Clear filters
            </Button>
          </div>
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground">
              {filtered.length} meal{filtered.length === 1 ? '' : 's'} · {category === 'all' ? 'all categories' : CATEGORIES.find((c) => c.value === category)?.label.toLowerCase()}
              {profile ? ` · fits ${profile.goal === 'lose' ? 'your cut' : profile.goal === 'gain' ? 'your bulk' : 'your maintenance'}` : ''}
            </p>
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {filtered.map((p) => (
                  <motion.li
                    layout
                    key={p.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.18 }}
                    className="flex gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm"
                  >
                    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 via-lime-50 to-amber-50 text-4xl">
                      <span role="img" aria-label={p.name}>{p.emoji}</span>
                      <span className="absolute -bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 shadow-sm">
                        <Flame className="h-2.5 w-2.5" /> {p.calories}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold leading-snug">{p.name}</h3>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{p.description}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1 text-[10px] font-medium">
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 px-1.5 py-0.5 text-red-700">
                          <Beef className="h-2.5 w-2.5" /> {p.protein}g
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-amber-700">
                          <Wheat className="h-2.5 w-2.5" /> {p.carbs}g
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-50 px-1.5 py-0.5 text-sky-700">
                          <Droplets className="h-2.5 w-2.5" /> {p.fat}g
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-base font-extrabold text-emerald-700">{fmtEGP(p.price)}</span>
                        <Button
                          size="sm"
                          className="h-9 gap-1 rounded-full px-4"
                          onClick={() => handleAdd(p)}
                          aria-label={`Add ${p.name} to box`}
                        >
                          <Plus className="h-4 w-4" /> Add
                        </Button>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
