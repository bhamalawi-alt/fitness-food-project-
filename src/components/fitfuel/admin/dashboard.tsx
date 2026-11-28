'use client'

import { useEffect, useState } from 'react'
import {
  ClipboardList, Users, UtensilsCrossed, RefreshCw, Repeat, UserCheck,
  TrendingUp, ShoppingCart, BadgeCheck, Download, Flame,
} from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { fetchJSON, fmtEGP } from '@/lib/api'
import { STATUS_OPTIONS, type StatsDTO } from '@/lib/types'
import { OrdersTab } from './orders-tab'
import { ClientsTab } from './clients-tab'
import { ProductsTab } from './products-tab'
import { SubscriptionsTab } from './subscriptions-tab'

export function AdminDashboard() {
  const [stats, setStats] = useState<StatsDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  const loadStats = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      setStats(await fetchJSON<StatsDTO>('/api/stats'))
    } catch {
      if (!silent) toast({ title: 'Failed to load stats', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  const cards = [
    { label: 'Store Revenue', value: stats ? fmtEGP(stats.revenue) : '—', sub: stats ? `${fmtEGP(stats.paidRevenue)} collected` : '', icon: TrendingUp, cls: 'text-emerald-600 bg-emerald-50' },
    { label: 'Orders', value: stats ? String(stats.orderCount) : '—', sub: stats ? `${stats.pendingCount} pending` : '', icon: ShoppingCart, cls: 'text-amber-600 bg-amber-50' },
    { label: 'Clients', value: stats ? String(stats.clientCount) : '—', sub: 'registered customers', icon: Users, cls: 'text-violet-600 bg-violet-50' },
    { label: 'Avg. Order Value', value: stats ? fmtEGP(stats.avgOrderValue) : '—', sub: stats ? `${stats.deliveredCount} delivered` : '', icon: BadgeCheck, cls: 'text-orange-600 bg-orange-50' },
    { label: 'Subscriptions MRR', value: stats ? fmtEGP(stats.subscriptionMRR) : '—', sub: stats ? `${fmtEGP(stats.subscriptionCollectedThisMonth)} collected this month` : '', icon: Repeat, cls: 'text-emerald-600 bg-emerald-50' },
    { label: 'Active Subscribers', value: stats ? String(stats.activeSubscriptions) : '—', sub: stats ? `${stats.expiringSubscriptions} expiring in 7 days · ${stats.todayDeliveries} deliveries today` : '', icon: UserCheck, cls: 'text-teal-600 bg-teal-50' },
  ]

  const exportCSV = () => {
    window.open('/api/export', '_blank')
    toast({ title: '📊 Sales journal exported', description: 'CSV ready for your accounting system.' })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Business Dashboard</h1>
          <p className="text-sm text-muted-foreground">Track clients, sales orders and menu performance.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => loadStats(true)}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
          <Button size="sm" className="gap-1.5" onClick={exportCSV}>
            <Download className="h-4 w-4" /> Export sales CSV
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)
          : cards.map((c) => (
              <Card key={c.label}>
                <CardContent className="flex items-start justify-between p-5">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{c.label}</p>
                    <p className="mt-1 text-2xl font-bold">{c.value}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{c.sub}</p>
                  </div>
                  <div className={`rounded-lg p-2.5 ${c.cls}`}>
                    <c.icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {/* Revenue sparkline as CSS bars (no chart lib issues) */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue — last 14 days</CardTitle>
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <RevenueBars data={stats.revenueByDay} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Order pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <div className="space-y-2">
                {STATUS_OPTIONS.map((s) => {
                  const count = stats.statusBreakdown.find((b) => b.status === s.value)?.count ?? 0
                  const pct = stats.orderCount ? (count / stats.orderCount) * 100 : 0
                  return (
                    <div key={s.value} className="flex items-center gap-3">
                      <span className="w-28 shrink-0 text-xs font-medium">{s.label}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-6 text-right text-xs font-semibold">{count}</span>
                    </div>
                  )
                })}
                {stats.orderCount === 0 && <p className="text-sm text-muted-foreground">No orders yet.</p>}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Flame className="h-4 w-4 text-emerald-600" /> Best sellers
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading || !stats ? (
              <Skeleton className="h-16 w-full" />
            ) : stats.topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sales data will appear here after the first orders.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {stats.topProducts.map((p, i) => (
                  <div key={p.name} className="flex items-center gap-3 rounded-lg border p-3">
                    <span className="text-2xl">{p.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        <span className="mr-1.5 text-xs text-muted-foreground">#{i + 1}</span>
                        {p.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{p.qty} sold · {fmtEGP(p.revenue)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ---------- Operational tabs ---------- */}
      <Tabs defaultValue="orders" className="mt-8">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="orders" className="gap-1.5">
            <ClipboardList className="h-4 w-4" /> Orders
          </TabsTrigger>
          <TabsTrigger value="subscriptions" className="gap-1.5">
            <Repeat className="h-4 w-4" /> Subscriptions
          </TabsTrigger>
          <TabsTrigger value="clients" className="gap-1.5">
            <Users className="h-4 w-4" /> Clients
          </TabsTrigger>
          <TabsTrigger value="products" className="gap-1.5">
            <UtensilsCrossed className="h-4 w-4" /> Menu
          </TabsTrigger>
        </TabsList>
        <TabsContent value="orders" className="mt-4">
          <OrdersTab onChanged={() => loadStats(true)} />
        </TabsContent>
        <TabsContent value="subscriptions" className="mt-4">
          <SubscriptionsTab onChanged={() => loadStats(true)} />
        </TabsContent>
        <TabsContent value="clients" className="mt-4">
          <ClientsTab />
        </TabsContent>
        <TabsContent value="products" className="mt-4">
          <ProductsTab onChanged={() => loadStats(true)} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function RevenueBars({ data }: { data: { date: string; revenue: number; orders: number }[] }) {
  const max = Math.max(...data.map((d) => d.revenue), 1)
  return (
    <div>
      <div className="flex h-36 items-end gap-1">
        {data.map((d) => (
          <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
            <div
              className={`w-full rounded-t-md transition-colors ${d.revenue > 0 ? 'bg-emerald-500 group-hover:bg-emerald-600' : 'bg-gray-100'}`}
              style={{ height: `${Math.max((d.revenue / max) * 100, d.revenue > 0 ? 6 : 2)}%` }}
            />
            <span className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-[10px] font-medium text-white group-hover:block">
              {d.date.slice(5)} · {fmtEGP(d.revenue)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
        <span>{data[0]?.date.slice(5)}</span>
        <span>{data[data.length - 1]?.date.slice(5)}</span>
      </div>
    </div>
  )
}
