"use client"
// Public landing + sign-in CTA
import { signIn } from 'next-auth/react'

export default function HomeSignInClient() {
  return (
    <main className="min-h-[100svh] flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 opacity-60" aria-hidden>
          <div className="absolute -top-40 -right-20 h-[28rem] w-[28rem] rounded-full blur-3xl" style={{background: 'radial-gradient( circle at 30% 30%, rgba(101,116,211,0.25), transparent 60%)'}} />
          <div className="absolute -bottom-40 -left-20 h-[28rem] w-[28rem] rounded-full blur-3xl" style={{background: 'radial-gradient( circle at 70% 70%, rgba(0,128,96,0.18), transparent 60%)'}} />
        </div>
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <h1 className="text-3xl sm:text-5xl font-semibold leading-tight">
                Multi-tenant Shopify Data Ingestion & Insights Service
              </h1>
              
              <p className="mt-4 text-base sm:text-lg text-muted max-w-prose">
                Track revenue, orders, customers, and inventory at a glance. Actionable insights, clean visuals, no fluff.
              </p>
              {/* CTA */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-black text-white hover:opacity-90 transition shadow-sm"
                >
                  <GoogleIcon />
                  Continue with Google
                </button>
                <span className="text-xs text-muted">No setup required. Secure sign-in only.</span>
              </div>
              {/* Quick bullets */}
              <div className="mt-8 flex gap-6 text-sm text-muted">
                <div className="flex items-center gap-2"><Dot /> Real-time trends</div>
                <div className="flex items-center gap-2"><Dot /> Inventory alerts</div>
                <div className="flex items-center gap-2"><Dot /> Multi-tenant</div>
              </div>
            </div>
            <div className="hidden lg:block">
              {/* Lightweight Preview (static mock, no data) */}
              <div className="card">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">Dashboard preview</h3>
                  <div className="h-2 w-2 rounded-full bg-green-500" />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <KPI label="Revenue" value="$24.3k" positive />
                  <KPI label="Orders" value="612" positive />
                  <KPI label="Returning" value="36%" />
                </div>
                <div className="mt-6 h-28 flex items-end gap-1">
                  {[18, 34, 22, 45, 36, 52, 40, 58, 62, 48, 66, 72].map((h, i) => (
                    <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-indigo-200 to-indigo-400" style={{ height: `${Math.max(8, h)}%` }} />
                  ))}
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-white shadow-sm border border-gray-200">
                    <div className="text-xs text-muted">Low stock</div>
                    <div className="mt-1 font-semibold">12 products</div>
                    <div className="mt-2 h-2 bg-gray-100 rounded">
                      <div className="h-2 bg-amber-400 rounded" style={{ width: '38%' }} />
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-white shadow-sm border border-gray-200">
                    <div className="text-xs text-muted">Checkout abandon</div>
                    <div className="mt-1 font-semibold">9.2%</div>
                    <div className="mt-2 h-2 bg-gray-100 rounded">
                      <div className="h-2 bg-rose-400 rounded" style={{ width: '18%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Feature icon={<ChartIcon />} title="Revenue & Orders" desc="Daily trends, WoW/MoM deltas, top customers." />
          <Feature icon={<UsersIcon />} title="Customers" desc="New vs returning, activity and cohorts." />
          <Feature icon={<BoxIcon />} title="Inventory" desc="Low/out-of-stock alerts per threshold." />
          <Feature icon={<BoltIcon />} title="Conversion" desc="Carts, checkouts, and abandonment rates." />
        </div>
      </section>
    </main>
  )
}

// Small presentational KPI card used in the preview mock
function KPI({ label, value, positive }) {
  return (
    <div className="p-3 rounded-lg bg-white shadow-sm border border-gray-200">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 font-semibold flex items-center gap-2">
        {value}
        <span className={`badge ${positive ? 'badge-up' : 'badge-neutral'}`}>{positive ? '+4.7%' : '—'}</span>
      </div>
    </div>
  )
}

// Single feature item card used in the features grid
function Feature({ icon, title, desc }) {
  return (
    <div className="card">
      <div className="flex items-start gap-3">
        <div className="icon-wrap">{icon}</div>
        <div>
          <div className="font-semibold">{title}</div>
          <div className="text-sm text-muted mt-1">{desc}</div>
        </div>
      </div>
    </div>
  )
}

// Google mark (SVG)
function GoogleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
      <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12 s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C33.531,6.053,28.971,4,24,4C12.955,4,4,12.955,4,24 s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
      <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,16.108,18.961,13,24,13c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657 C33.531,6.053,28.971,4,24,4C16.318,4,9.676,8.338,6.306,14.691z"/>
      <path fill="#4CAF50" d="M24,44c5.171,0,9.86-1.977,13.409-5.2l-6.191-5.238C29.211,35.091,26.715,36,24,36 c-5.202,0-9.616-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
      <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.793,2.237-2.231,4.166-3.994,5.562 c0.001-0.001,0.002-0.001,0.003-0.002l6.191,5.238C36.992,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
    </svg>
  )
}

// Small dot bullet used in the quick list
function Dot() {
  return <span className="inline-block w-1.5 h-1.5 rounded-full bg-gray-300" />
}

// Simple outline icons for features grid
function ChartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-brand">
      <path d="M4 19V5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10 19V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16 19V13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M20 19V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-brand">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="9" cy="7" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function BoxIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-brand">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.27 6.96L12 12l8.73-5.04" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function BoltIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-brand">
      <path d="M13 3L4 14h7l-1 7 9-11h-7l1-7z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}
