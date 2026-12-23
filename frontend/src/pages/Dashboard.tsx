import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorNote, Field } from '../components/ui'
import { api } from '../lib/api'
import { useSession } from '../lib/auth'
import { money, today } from '../lib/format'
import type { Dashboard as Data } from '../lib/types'

export default function Dashboard() {
  const { currency } = useSession().workspace
  const [month, setMonth] = useState(today().slice(0, 7))
  const { data, error } = useQuery({
    queryKey: ['dashboard', month],
    queryFn: () => api<Data>(`/dashboard?month=${month}`),
  })

  const [year, monthNumber] = month.split('-').map(Number)
  const days = Array.from({ length: new Date(year, monthNumber, 0).getDate() }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`
    return { date, total: data?.daily.find((d) => d.date === date)?.total ?? 0 }
  })
  const peak = Math.max(1, ...days.map((d) => d.total))

  return (
    <>
      <header className="page-header">
        <div><p className="eyebrow">Overview</p><h1>Dashboard</h1><p>Your spending at a glance.</p></div>
        <div style={{ width: 150 }}>
          <Field label="Month">
            <input type="month" className="input" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          </Field>
        </div>
      </header>
      <ErrorNote error={error} />
      {!data ? !error && <p className="text-slate-500">Loading…</p> : <>
        <div className="metric-grid">
          {[
            ['Spent this month', money(data.total, currency), '↗'],
            ['Previous month', money(data.previous_total, currency), '◷'],
            ['Expenses', String(data.count), '#'],
          ].map(([label, value, accent]) => (
            <div key={label} className="card metric-card">
              <p className="metric-label">{label}</p>
              <p className="metric-value">{value}</p>
              <div className="metric-accent">{accent}</div>
            </div>
          ))}
        </div>

        <section className="card chart-card">
          <div className="chart-header"><h2>Daily spending</h2><span>{days.length} days</span></div>
          <div className="bar-chart">
            {days.map((d) => (
              <div key={d.date} title={`${d.date}: ${money(d.total, currency)}`}
                className="bar"
                style={{ height: `${(d.total / peak) * 100}%`, minHeight: 2 }} />
            ))}
          </div>
        </section>

        <section className="card category-card">
          <h2 className="font-semibold">By category</h2>
          {data.categories.map((c) => {
            const over = c.budget !== null && c.total > c.budget
            const share = c.total / (c.budget ?? Math.max(1, data.total))
            return (
              <div key={c.id} className="category-row">
                <div className="mb-1 flex justify-between gap-3 text-sm">
                  <span>{c.name}</span>
                  <span className={`tabular-nums ${over ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
                    {money(c.total, currency)}
                    {c.budget !== null && ` of ${money(c.budget, currency)}`}
                    {over && ' · over budget'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full" style={{ width: `${Math.min(100, share * 100)}%`, background: over ? '#dc2626' : c.color }} />
                </div>
              </div>
            )
          })}
        </section>
      </>}
    </>
  )
}
