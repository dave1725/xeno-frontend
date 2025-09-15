"use client"
// Dashboard UI (client) – fetches protected metrics and renders charts/cards
import { useEffect, useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'

export default function DashboardClient() {
  const [start, setStart] = useState(() => new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().slice(0,10))
  const [end, setEnd] = useState(() => new Date().toISOString().slice(0,10))
  const [tenants, setTenants] = useState([])
  const [shop, setShop] = useState('')
  const [data, setData] = useState(null)
  const [products, setProducts] = useState([])
  const [invFilter, setInvFilter] = useState('all') // all | low | out | ok
  const [invQuery, setInvQuery] = useState('')
  const [loading, setLoading] = useState(false)

  const usd = useMemo(() => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }), [])
  const usdExact = useMemo(() => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }), [])
  const pctFmt = useMemo(() => new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 }), [])
  const revenueMax = useMemo(() => Math.max(0, ...((data?.series)||[]).map(d => d.revenue)), [data])
  const ordersMax = useMemo(() => Math.max(0, ...((data?.series)||[]).map(d => d.orders)), [data])
  const pieColors = ['#5C6AC4','#3BA0FF','#34D399','#F59E0B','#EF4444','#6366F1','#EC4899','#06B6D4','#10B981','#84CC16']
  
  const hasTrendData = useMemo(() => {
    const prevOrders = data?.trends?.orders?.previous || 0
    const prevRevenue = data?.trends?.revenue?.previous || 0
    return prevOrders > 0 || prevRevenue > 0
  }, [data])
  
  const dow = data?.insights?.ordersByDOW || []
  const newCustomersSeries = data?.insights?.newCustomersSeries || []

  // Inline icon components (outline, 24x24)
  const Icon = {
    Info: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <circle cx="12" cy="12" r="9" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8.25h.01M11.25 11.25h1.5v4.5h-1.5z" />
      </svg>
    ),
    Users: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.127a9 9 0 1 0-6 0M12 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
      </svg>
    ),
    ClipboardList: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 3.75h6A2.25 2.25 0 0 1 17.25 6v12A2.25 2.25 0 0 1 15 20.25H9A2.25 2.25 0 0 1 6.75 18V6A2.25 2.25 0 0 1 9 3.75Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25h6M9 12h6M9 15.75h4.5" />
      </svg>
    ),
    Currency: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v18m4.5-13.5H9.75a3.75 3.75 0 1 0 0 7.5H14.25" />
      </svg>
    ),
    Banknotes: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    ),
    TrendUp: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 17l7-7 4 4 7-7" />
      </svg>
    ),
    Rotate: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12A7.5 7.5 0 0 1 20 9m0 0v4m0-4h-4" />
      </svg>
    ),
    Building: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 20.25h16.5M4.5 20.25V7.5a1.5 1.5 0 0 1 1.5-1.5h12a1.5 1.5 0 0 1 1.5 1.5v12.75" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 10.5h.75m2.25 0h.75m2.25 0h.75M8.25 13.5h.75m2.25 0h.75m2.25 0h.75" />
      </svg>
    ),
    Cube: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l8.5 4.9v7.2L12 20.9 3.5 15.1V7.9L12 3Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.5 7.9 12 12 3.5 7.9" />
      </svg>
    ),
    Alert: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l9 16H3l9-16Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01" />
      </svg>
    ),
    UsersArrow: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 7.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 21a7.5 7.5 0 0 1 18 0" />
      </svg>
    ),
    Pie: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v9h9A9 9 0 1 1 12 3Z" />
      </svg>
    ),
    Bars: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5V9m6 10.5V4.5m6 15V12" />
      </svg>
    ),
    Line: (props) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 17l6-6 4 4 8-8" />
      </svg>
    ),
  }

  // Tiny inline sparkline component for KPI cards
  const Sparkline = ({ data = [], dataKey, stroke = '#5C6AC4', height = 40 }) => (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
          <Line type="monotone" dataKey={dataKey} stroke={stroke} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )

  // Load main metrics + inventory for current tenant/date range
  async function load() {
    setLoading(true)
    const params = new URLSearchParams({ start, end })
    if (shop) params.set('shop', shop)
    const res = await fetch(`/api/metrics?${params.toString()}`)
    const json = await res.json()
    setData(json)
    // fetch products inventory for visibility
    try {
      const p = new URLSearchParams()
      if (shop) p.set('shop', shop)
      const pr = await fetch(`/api/metrics/products?${p.toString()}`)
      const pj = await pr.json()
      setProducts(Array.isArray(pj.products) ? pj.products : [])
    } catch {
      setProducts([])
    }
    setLoading(false)
  }

  // Fetch tenants on mount
  useEffect(() => {
    fetch('/api/metrics/tenants').then(r => r.json()).then(j => {
      const list = j.tenants || []
      setTenants(list)
      if (!shop && list.length) setShop(list[0].shop)
    }).catch(() => {})
  }, [])

  // Auto-load when tenant is selected for the first time
  useEffect(() => { if (shop) load() }, [shop])

  return (
    <main className="min-h-screen bg-white">
  <div className="mx-auto max-w-6xl p-8 space-y-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Insights</h1>
          <p className="text-sm text-gray-500 mt-1">
            {loading && 'Loading…'}
            {!loading && data?.error && <span className="text-red-600">Error: {data.error}</span>}
            {!loading && data?.range && `${data.range.start} → ${data.range.end} (${data.tenant.shop})`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm text-gray-700 flex items-center gap-2">
            <span>Tenant</span>
            <select value={shop} onChange={e => setShop(e.target.value)} className="input">
              {tenants.map(t => (
                <option key={t.id} value={t.shop}>{t.name || t.shop}</option>
              ))}
            </select>
          </label>
          <label className="text-sm text-gray-700 flex items-center gap-2">
            <span>Start</span>
            <input type="date" value={start} onChange={e => setStart(e.target.value)} className="input" />
          </label>
          <label className="text-sm text-gray-700 flex items-center gap-2">
            <span>End</span>
            <input type="date" value={end} onChange={e => setEnd(e.target.value)} className="input" />
          </label>
          <button className="px-3 py-1.5 rounded-lg bg-black text-white disabled:opacity-60" onClick={load} disabled={loading}>Refresh</button>
        </div>
      </header>

      {/* Catalog & Tenants section */}
      {data && (
        <section className="space-y-4">
          <div className="section-heading">
            <h2 className="text-lg font-medium">Catalog & Tenants</h2>
            <div className="section-divider" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="card">
              <div className="text-sm text-gray-500 flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 ring-1 ring-gray-200"><Icon.Building className="h-5 w-5 text-gray-500" /></span> Tenants</div>
              <div className="text-2xl font-semibold">{(data?.totals?.tenants || 0).toLocaleString()}</div>
              <div className="text-xs text-gray-500">Across all tenants</div>
            </div>
            <div className="card">
              <div className="text-sm text-gray-500 flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 ring-1 ring-gray-200"><Icon.Cube className="h-5 w-5 text-gray-500" /></span> Products</div>
              <div className="text-2xl font-semibold">{(data?.totals?.products || 0).toLocaleString()}</div>
            </div>
            <div className="card">
              <div className="text-sm text-gray-500 flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 ring-1 ring-gray-200"><Icon.Alert className="h-5 w-5 text-gray-500" /></span> Low Stock</div>
              <div className="text-2xl font-semibold">{(data?.totals?.lowStock || 0).toLocaleString()}</div>
              <div className="text-xs text-gray-500">Below threshold</div>
            </div>
          </div>
        </section>
      )}

      {/* Key metrics section */}
      {data && (
        <section className="space-y-4">
          <div className="section-heading">
            <h2 className="text-lg font-medium flex items-center gap-2"><Icon.Bars className="h-5 w-5 text-gray-400" /> Key metrics</h2>
            <div className="section-divider" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card metric-card">
              <div className="text-sm text-gray-500 flex items-center gap-2"><span className="icon-wrap"><Icon.Users className="h-5 w-5 text-gray-600" /></span> <span className="text-gray-700">Customers</span></div>
              <div className="mt-3 grid grid-cols-2 gap-6">
                <div className="stat">
                  <div className="label">Active (3+ orders)</div>
                  <div className="value">{(data?.totals?.customersActive || 0).toLocaleString()}</div>
                </div>
                <div className="stat">
                  <div className="label">Dormant (&lt;3 orders)</div>
                  <div className="value">{(data?.totals?.customersDormant || 0).toLocaleString()}</div>
                </div>
              </div>
              <div className="infobox">
                <Icon.Info className="h-4 w-4 mt-[2px] text-gray-500" />
                <div>
                  <div>Active = 3+ lifetime orders. Dormant = fewer than 3.</div>
                  <div>Total = all customers for this tenant.</div>
                </div>
              </div>
              <div className="mt-1 text-xs text-gray-500">Total: {(data?.totals?.customersAllTime || 0).toLocaleString()}</div>
            </div>
            <div className="card metric-card">
              <div className="text-sm text-gray-500 flex items-center gap-2"><span className="icon-wrap"><Icon.ClipboardList className="h-5 w-5 text-gray-600" /></span> <span className="text-brand">Total Orders</span></div>
              <div className="metric-value mt-2">{(data?.totals?.orders || 0).toLocaleString()}</div>
              <div className="mt-3">
                <Sparkline data={data.series || []} dataKey="orders" stroke="#5C6AC4" height={44} />
              </div>
              <div className="infobox">
                <Icon.Info className="h-4 w-4 mt-[2px] text-gray-500" />
                <div>Total orders placed within the selected date range.</div>
              </div>
            </div>
            <div className="card metric-card">
              <div className="text-sm text-gray-500 flex items-center gap-2"><span className="icon-wrap"><Icon.Currency className="h-5 w-5 text-gray-600" /></span> <span className="text-accent">Revenue</span></div>
              <div className="metric-value mt-2 text-accent">{usd.format(data?.totals?.revenue || 0)}</div>
              <div className="mt-3">
                <Sparkline data={data.series || []} dataKey="revenue" stroke="#008060" height={44} />
              </div>
              <div className="infobox">
                <Icon.Info className="h-4 w-4 mt-[2px] text-gray-500" />
                <div>Gross revenue in the selected date range.</div>
              </div>
            </div>
            <div className="card metric-card">
              <div className="text-sm text-gray-500 flex items-center gap-2"><span className="icon-wrap"><Icon.Banknotes className="h-5 w-5 text-gray-600" /></span> <span className="text-gray-700">Average Order Value</span></div>
              <div className="metric-value mt-2 flex items-center gap-2">{usdExact.format(data.aov || 0)}
                {typeof data?.trends?.revenue?.current === 'number' && typeof data?.trends?.orders?.current === 'number' && typeof data?.trends?.revenue?.previous === 'number' && typeof data?.trends?.orders?.previous === 'number' && (
                  (() => {
                    const currOrders = data.trends.orders.current || 0
                    const currRevenue = data.trends.revenue.current || 0
                    const prevOrders = data.trends.orders.previous || 0
                    const prevRevenue = data.trends.revenue.previous || 0
                    const prevAOV = prevOrders ? prevRevenue / prevOrders : 0
                    const delta = (data.aov || 0) - prevAOV
                    const cls = delta > 0 ? 'badge-up' : delta < 0 ? 'badge-down' : 'badge-neutral'
                    const sym = delta > 0 ? '▲' : delta < 0 ? '▼' : '—'
                    return <span className={`badge ${cls}`}>{sym}</span>
                  })()
                )}
              </div>
              <div className="infobox">
                <Icon.Info className="h-4 w-4 mt-[2px] text-gray-500" />
                <div>Average per order = revenue ÷ orders.</div>
              </div>
            </div>
          </div>

          {hasTrendData ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="card">
                <div className="text-sm text-gray-500 flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 ring-1 ring-gray-200"><Icon.TrendUp className="h-5 w-5 text-gray-500" /></span> Orders vs previous period</div>
                <div className="text-2xl font-semibold flex items-center gap-2">
                  {typeof data.trends?.orders?.deltaPct === 'number' ? `${data.trends.orders.deltaPct.toFixed(1)}%` : '—'}
                  {typeof data.trends?.orders?.deltaPct === 'number' && (
                    <span className={`badge ${data.trends.orders.deltaPct > 0 ? 'badge-up' : data.trends.orders.deltaPct < 0 ? 'badge-down' : 'badge-neutral'}`}>
                      {data.trends.orders.deltaPct > 0 ? '▲' : data.trends.orders.deltaPct < 0 ? '▼' : '—'}
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-500">vs prev period</div>
              </div>
              <div className="card">
                <div className="text-sm text-gray-500 flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 ring-1 ring-gray-200"><Icon.TrendUp className="h-5 w-5 text-gray-500" /></span> Revenue vs previous period</div>
                <div className="text-2xl font-semibold flex items-center gap-2">
                  {typeof data.trends?.revenue?.deltaPct === 'number' ? `${data.trends.revenue.deltaPct.toFixed(1)}%` : '—'}
                  {typeof data.trends?.revenue?.deltaPct === 'number' && (
                    <span className={`badge ${data.trends.revenue.deltaPct > 0 ? 'badge-up' : data.trends.revenue.deltaPct < 0 ? 'badge-down' : 'badge-neutral'}`}>
                      {data.trends.revenue.deltaPct > 0 ? '▲' : data.trends.revenue.deltaPct < 0 ? '▼' : '—'}
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-500">vs prev period</div>
              </div>
              <div className="card">
                <div className="text-sm text-gray-500 flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 ring-1 ring-gray-200"><Icon.UsersArrow className="h-5 w-5 text-gray-500" /></span> Returning Rate</div>
                <div className="text-2xl font-semibold flex items-center gap-2">
                  {typeof data?.conversion?.returning_rate === 'number' ? `${Math.round(data.conversion.returning_rate * 100)}%` : '—'}
                  {typeof data?.conversion?.returning_rate === 'number' && typeof data?.conversion?.returning_rate_prev === 'number' && (
                    (() => {
                      const curr = data.conversion.returning_rate || 0
                      const prev = data.conversion.returning_rate_prev || 0
                      const d = curr - prev
                      const cls = d > 0 ? 'badge-up' : d < 0 ? 'badge-down' : 'badge-neutral'
                      const sym = d > 0 ? '▲' : d < 0 ? '▼' : '—'
                      return <span className={`badge ${cls}`}>{sym}</span>
                    })()
                  )}
                </div>
                <div className="infobox">
                  <Icon.Info className="h-4 w-4 mt-[2px] text-gray-500" />
                  <div>Share of customers with 2+ orders within the selected period.</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              <div className="card">
                <div className="text-sm text-gray-500 flex items-center gap-2"><span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gray-50 ring-1 ring-gray-200"><Icon.UsersArrow className="h-5 w-5 text-gray-500" /></span> Returning Rate</div>
                <div className="text-2xl font-semibold">{typeof data?.conversion?.returning_rate === 'number' ? `${Math.round(data.conversion.returning_rate * 100)}%` : '—'}</div>
                <div className="infobox">
                  <Icon.Info className="h-4 w-4 mt-[2px] text-gray-500" />
                  <div>WoW/MoM trends will appear once there’s enough historical data.</div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      


  {/* Performance charts & inventory */}
  <section className="space-y-4">
        <div className="section-heading">
          <h2 className="text-lg font-medium">Performance</h2>
          <div className="section-divider" />
        </div>
        {products.length > 0 && (
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium flex items-center gap-2"><Icon.Cube className="h-5 w-5 text-gray-400" /> Inventory</h3>
              <div className="flex items-center gap-2">
                <input className="input" placeholder="Search product…" value={invQuery} onChange={e => setInvQuery(e.target.value)} />
                <div className="flex gap-1 text-sm">
                  {['all','low','out','ok'].map(key => (
                    <button key={key} onClick={() => setInvFilter(key)} className={`px-2 py-1 rounded-md border ${invFilter===key ? 'bg-gray-100 border-gray-300' : 'border-gray-200'}`}>
                      {key==='all'?'All':key==='low'?'Low':key==='out'?'Out':'OK'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="max-h-72 overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500">
                    <th className="py-2 pr-2">Product</th>
                    <th className="py-2 pr-2">Inventory</th>
                    <th className="py-2 pr-2">Threshold</th>
                    <th className="py-2 pr-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const q = invQuery.trim().toLowerCase()
                    const filtered = products.filter(p => {
                      if (q && !(p.title||'').toLowerCase().includes(q)) return false
                      if (invFilter === 'low') return p.lowStock && !p.outOfStock
                      if (invFilter === 'out') return p.outOfStock
                      if (invFilter === 'ok') return !p.lowStock && !p.outOfStock
                      return true
                    })
                    return filtered.map(row => {
                    const status = row.outOfStock ? 'Out of stock' : row.lowStock ? 'Low' : 'OK'
                    const cls = row.outOfStock ? 'text-red-700' : row.lowStock ? 'text-amber-700' : 'text-green-700'
                    return (
                      <tr key={row.id} className="border-t border-gray-100">
                        <td className="py-2 pr-2">{row.title}</td>
                        <td className="py-2 pr-2">{row.inventory}</td>
                        <td className="py-2 pr-2">{row.threshold}</td>
                        <td className={`py-2 pr-2 font-medium ${cls}`}>{status}</td>
                      </tr>
                    )
                    })
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <div className="card">
          <h3 className="font-medium mb-3 flex items-center gap-2"><Icon.Line className="h-5 w-5 text-gray-400" /> Orders & Revenue by date</h3>
          <div className="h-[360px]">
            {loading ? (
              <div className="h-full skeleton" />
            ) : data ? (
              <ResponsiveContainer>
                <LineChart data={data.series} margin={{ left: 16, right: 16, top: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="left" domain={[0, Math.max(5, ordersMax)]} tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, Math.max(10, revenueMax)]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line yAxisId="left" type="monotone" dataKey="orders" name="Orders" stroke="#5c6ac4" strokeWidth={2} dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="revenue" name="Revenue" stroke="#008060" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-sm text-gray-500">{loading ? 'Loading…' : 'Select a tenant and refresh'}</div>
            )}
          </div>
        </div>
        <div className="card">
          <h3 className="font-medium mb-3 flex items-center gap-2"><Icon.Bars className="h-5 w-5 text-gray-400" /> Top 5 customers by spend</h3>
          <div className="h-[360px]">
            {loading ? (
              <div className="h-full skeleton" />
            ) : data ? (
              <ResponsiveContainer>
                <BarChart data={data.topCustomers} layout="vertical" margin={{ left: 16, right: 16, top: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={200} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="total" name="Spend" fill="#5c6ac4" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-sm text-gray-500">{loading ? 'Loading…' : 'Select a tenant and refresh'}</div>
            )}
          </div>
        </div>
      </section>

      {/* Insights section */}
      {data && (
        <section className="space-y-4">
          <div className="section-heading">
            <h2 className="text-lg font-medium">Insights</h2>
            <div className="section-divider" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card lg:col-span-2">
              <h3 className="font-medium mb-3 flex items-center gap-2"><Icon.Bars className="h-5 w-5 text-gray-400" /> Orders by day of week</h3>
              <div className="h-[300px]">
                <ResponsiveContainer>
                  <BarChart data={dow} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar yAxisId="left" dataKey="count" name="Orders" fill="#5c6ac4" />
                    <Bar yAxisId="right" dataKey="revenue" name="Revenue" fill="#008060" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="card">
              <div className="text-sm text-gray-500">Avg orders per purchasing customer</div>
              <div className="text-2xl font-semibold">{(data?.insights?.avgOrdersPerPurchasingCustomer || 0).toFixed(2)}</div>
              <div className="text-xs text-gray-500">Within selected period</div>
              <div className="mt-4 text-sm text-gray-500">Top 5 revenue share</div>
              <div className="text-2xl font-semibold">{typeof data?.insights?.top5RevenueShare === 'number' ? `${Math.round(data.insights.top5RevenueShare * 100)}%` : '—'}</div>
              <div className="mt-4 text-sm text-gray-500">New products</div>
              <div className="text-2xl font-semibold">{(data?.insights?.newProducts || 0).toLocaleString()}</div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card">
              <div className="text-sm text-gray-500">Catalog concentration (HHI)</div>
              <div className="mt-2 text-xs text-gray-500">Vendor HHI</div>
              <div className="text-xl font-semibold">{(data?.insights?.vendorConcentrationHHI || 0).toFixed(3)}</div>
              <div className="mt-2 text-xs text-gray-500">Product type HHI</div>
              <div className="text-xl font-semibold">{(data?.insights?.productTypeConcentrationHHI || 0).toFixed(3)}</div>
              <div className="infobox mt-3">
                <Icon.Info className="h-4 w-4 mt-[2px] text-gray-500" />
                <div>HHI near 1 indicates concentration; lower is more diversified.</div>
              </div>
            </div>
            <div className="card lg:col-span-2">
              <h3 className="font-medium mb-3 flex items-center gap-2"><Icon.Line className="h-5 w-5 text-gray-400" /> New customers per day</h3>
              <div className="h-[220px]">
                <ResponsiveContainer>
                  <LineChart data={newCustomersSeries} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" name="New customers" stroke="#5c6ac4" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>
      )}

      {data && (
        <section className="space-y-4">
          <div className="section-heading">
            <h2 className="text-lg font-medium">Conversion</h2>
            <div className="section-divider" />
          </div>
          <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
            <h3 className="font-medium mb-3">Checkout & Abandonment</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-gray-500">Checkout Started</div>
                <div className="text-xl font-semibold">{data.events?.checkout_started || 0}</div>
              </div>
              <div>
                <div className="text-gray-500">Cart Abandoned</div>
                <div className="text-xl font-semibold">{data.events?.cart_abandoned || 0}</div>
              </div>
              <div>
                <div className="text-gray-500">Cart Activity</div>
                <div className="text-xl font-semibold">{data.events?.cart_updated || 0}</div>
              </div>
              <div>
                <div className="text-gray-500">Checkout Abandoned</div>
                <div className="text-xl font-semibold">{data.events?.checkout_abandoned || data.events?.cart_abandoned || 0}</div>
              </div>
              <div>
                <div className="text-gray-500">Order/Checkout</div>
                <div className="text-xl font-semibold">{typeof data.conversion?.order_to_checkout === 'number' ? `${Math.round(data.conversion.order_to_checkout * 100)}%` : '—'}</div>
              </div>
              <div>
                <div className="text-gray-500">Checkout Abandonment</div>
                <div className="text-xl font-semibold">{typeof data.conversion?.checkout_abandonment_rate === 'number' ? `${Math.round(data.conversion.checkout_abandonment_rate * 100)}%` : '—'}</div>
              </div>
              <div>
                <div className="text-gray-500">Cart Abandonment</div>
                <div className="text-xl font-semibold">{typeof data.conversion?.cart_abandonment_rate === 'number' ? `${Math.round(data.conversion.cart_abandonment_rate * 100)}%` : '—'}</div>
              </div>
            </div>
            {(!data.events?.checkout_started && !data.events?.cart_abandoned) && (
              <div className="infobox mt-4">
                <Icon.Info className="h-4 w-4 mt-[2px] text-gray-500" />
                <div>No checkout or cart events found in this range. If you haven’t instrumented events yet, this can stay at 0. We approximate checkout abandonment as checkout_started − orders when possible.</div>
              </div>
            )}
          </div>
        </section>
      )}

      {data && (
        <section className="space-y-4">
          <div className="section-heading">
            <h2 className="text-lg font-medium">Breakdowns</h2>
            <div className="section-divider" />
          </div>
          <div className="card">
            <h3 className="font-medium mb-1 flex items-center gap-2"><Icon.Pie className="h-5 w-5 text-gray-400" /> By Product Type</h3>
            <div className="text-xs text-muted mb-3">Top 10 categories by product count</div>
            <div className="h-[360px]">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.breakdowns?.productType || []} dataKey="count" nameKey="name" outerRadius={100} label>
                    {(data.breakdowns?.productType || []).map((entry, idx) => (
                      <Cell key={`pt-${idx}`} fill={pieColors[idx % pieColors.length]} />
                    ))}
                  </Pie>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card">
            <h3 className="font-medium mb-1 flex items-center gap-2"><Icon.Pie className="h-5 w-5 text-gray-400" /> By Vendor</h3>
            <div className="text-xs text-muted mb-3">Top 10 categories by product count</div>
            <div className="h-[360px]">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={data.breakdowns?.vendor || []} dataKey="count" nameKey="name" outerRadius={100} label>
                    {(data.breakdowns?.vendor || []).map((entry, idx) => (
                      <Cell key={`v-${idx}`} fill={pieColors[idx % pieColors.length]} />
                    ))}
                  </Pie>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      
      </div>
    </main>
  )
}
