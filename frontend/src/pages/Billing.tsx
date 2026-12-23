import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ErrorNote } from '../components/ui'
import { api } from '../lib/api'
import { money } from '../lib/format'
import type { Billing as Data } from '../lib/types'

export default function Billing() {
  const client = useQueryClient()
  const { data, error } = useQuery({ queryKey: ['billing'], queryFn: () => api<Data>('/billing') })
  const change = useMutation({
    mutationFn: (plan: string) => api('/billing', 'PUT', { plan }),
    onSuccess: () => client.invalidateQueries(),
  })

  return (
    <>
      <header className="page-header">
        <div><p className="eyebrow">Subscription</p><h1>Your plan</h1><p>Choose the plan that fits your workspace.</p></div>
      </header>
      <ErrorNote error={error ?? change.error} />
      {data && <>
        <p className="text-slate-600">You have added {data.used_this_month} expenses this month.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {Object.entries(data.plans).map(([key, plan]) => (
            <div key={key} className={`card space-y-3 ${data.current === key ? 'ring-2 ring-emerald-600' : ''}`}>
              <h2 className="text-lg font-semibold">{plan.name}</h2>
              <p className="text-3xl font-bold">{money(plan.price)}<span className="text-sm font-normal text-slate-500"> / month</span></p>
              <ul className="space-y-1 text-sm text-slate-600">
                <li>{plan.expenses_per_month ? `${plan.expenses_per_month} new expenses a month` : 'Unlimited expenses'}</li>
                <li>Dashboard and budgets</li>
                <li>{plan.csv_export ? 'CSV export' : 'No CSV export'}</li>
              </ul>
              {data.current === key
                ? <p className="text-sm font-medium text-emerald-700">Current plan</p>
                : data.demo_switching && (
                  <button className="btn-primary" onClick={() => change.mutate(key)} disabled={change.isPending}>
                    Switch to {plan.name} (demo, no payment)
                  </button>
                )}
            </div>
          ))}
        </div>
        {!data.demo_switching && <p className="text-sm text-slate-500">Online payments are not set up yet.</p>}
      </>}
    </>
  )
}
