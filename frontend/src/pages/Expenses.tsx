import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorNote, Field, Modal } from '../components/ui'
import { api, download } from '../lib/api'
import { useSession } from '../lib/auth'
import { money, today } from '../lib/format'
import type { Category, Expense, Page } from '../lib/types'

const METHODS = ['cash', 'upi', 'card', 'bank']

export default function Expenses() {
  const { currency } = useSession().workspace
  const client = useQueryClient()
  const [filters, setFilters] = useState({ search: '', category_id: '', from: '', to: '' })
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Expense | 'new' | null>(null)

  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString()
  const list = useQuery({
    queryKey: ['expenses', query, page],
    queryFn: () => api<Page<Expense>>(`/expenses?${query}&page=${page}`),
    placeholderData: keepPreviousData,
  })
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<{ data: Category[] }>('/categories') })

  const refresh = () => Promise.all(
    ['expenses', 'dashboard', 'billing'].map((key) => client.invalidateQueries({ queryKey: [key] })),
  )
  const remove = useMutation({
    mutationFn: (id: number) => api(`/expenses/${id}`, 'DELETE'),
    onSuccess: async () => {
      // Step back if the last row on this page was removed.
      if (list.data?.data.length === 1 && page > 1) setPage(page - 1)
      await refresh()
    },
  })
  const exportCsv = useMutation({ mutationFn: () => download(`/expenses/export?${query}`, 'expenses.csv') })

  const setFilter = (name: keyof typeof filters, value: string) => {
    setFilters((f) => ({ ...f, [name]: value }))
    setPage(1)
  }

  return (
    <>
      <header className="page-header">
        <div><p className="eyebrow">Transactions</p><h1>Expenses</h1><p>Review and manage your spending.</p></div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => exportCsv.mutate()} disabled={exportCsv.isPending}>Export CSV</button>
          <button className="btn-primary" onClick={() => setEditing('new')}>Add expense</button>
        </div>
      </header>

      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Search"><input className="input" value={filters.search} onChange={(e) => setFilter('search', e.target.value)} /></Field>
        <Field label="Category">
          <select className="input" value={filters.category_id} onChange={(e) => setFilter('category_id', e.target.value)}>
            <option value="">All</option>
            {categories.data?.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="From"><input type="date" className="input" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} /></Field>
        <Field label="To"><input type="date" className="input" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} /></Field>
      </div>

      <ErrorNote error={list.error ?? remove.error ?? exportCsv.error} />

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>{['Date', 'Title', 'Category', 'Paid by', 'Amount', ''].map((h, i) => <th key={i} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.data?.data.map((e) => (
              <tr key={e.id}>
                <td className="px-4 py-3 whitespace-nowrap">{e.spent_on}</td>
                <td className="px-4 py-3">{e.title}</td>
                <td className="px-4 py-3">
                  <span className="mr-2 inline-block size-2 rounded-full" style={{ background: e.category.color }} />{e.category.name}
                </td>
                <td className="px-4 py-3 capitalize">{e.payment_method === 'upi' ? 'UPI' : e.payment_method}</td>
                <td className="px-4 py-3 font-medium whitespace-nowrap tabular-nums">{money(e.amount, currency)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <button className="mr-3 text-emerald-700 underline" onClick={() => setEditing(e)}>Edit</button>
                  <button className="text-red-700 underline" onClick={() => window.confirm(`Delete "${e.title}"?`) && remove.mutate(e.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.data?.data.length === 0 && <p className="p-6 text-center text-slate-500">No expenses found. Add one or change the filters.</p>}
      </div>

      {list.data && list.data.meta.last_page > 1 && (
        <div className="flex items-center justify-between text-sm">
          <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {list.data.meta.current_page} of {list.data.meta.last_page}</span>
          <button className="btn-ghost" disabled={page >= list.data.meta.last_page} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      {editing && (
        <ExpenseForm expense={editing === 'new' ? null : editing} categories={categories.data?.data ?? []}
          onClose={() => setEditing(null)} onSaved={refresh} />
      )}
    </>
  )
}

function ExpenseForm({ expense, categories, onClose, onSaved }: {
  expense: Expense | null
  categories: Category[]
  onClose: () => void
  onSaved: () => Promise<unknown>
}) {
  const save = useMutation({
    mutationFn: (body: object) => api(expense ? `/expenses/${expense.id}` : '/expenses', expense ? 'PUT' : 'POST', body),
    onSuccess: async () => { await onSaved(); onClose() },
  })

  return (
    <Modal title={expense ? 'Edit expense' : 'Add expense'} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => {
        e.preventDefault()
        save.mutate(Object.fromEntries(new FormData(e.currentTarget)))
      }}>
        <Field label="Title"><input name="title" className="input" required maxLength={120} defaultValue={expense?.title} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount"><input name="amount" type="number" step="0.01" min="0.01" className="input" required defaultValue={expense?.amount} /></Field>
          <Field label="Date"><input name="spent_on" type="date" className="input" required defaultValue={expense?.spent_on ?? today()} /></Field>
          <Field label="Category">
            {/* key: re-apply the default once categories have loaded */}
            <select key={categories.length} name="category_id" className="input" required defaultValue={expense?.category.id}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Paid by">
            <select name="payment_method" className="input" defaultValue={expense?.payment_method ?? 'upi'}>
              {METHODS.map((m) => <option key={m} value={m}>{m.toUpperCase()}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Notes"><textarea name="notes" className="input" maxLength={1000} defaultValue={expense?.notes ?? ''} /></Field>
        <ErrorNote error={save.error} />
        <button className="btn-primary w-full" disabled={save.isPending}>Save expense</button>
      </form>
    </Modal>
  )
}
