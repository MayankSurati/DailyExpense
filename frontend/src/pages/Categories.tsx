import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ErrorNote, Field } from '../components/ui'
import { api } from '../lib/api'
import type { Category } from '../lib/types'

export default function Categories() {
  const client = useQueryClient()
  const list = useQuery({ queryKey: ['categories'], queryFn: () => api<{ data: Category[] }>('/categories') })
  const refresh = () => client.invalidateQueries()

  const save = useMutation({
    mutationFn: ({ id, form }: { id?: number; form: HTMLFormElement }) => {
      const data = Object.fromEntries(new FormData(form))
      return api(id ? `/categories/${id}` : '/categories', id ? 'PUT' : 'POST', {
        ...data, monthly_budget: data.monthly_budget || null,
      })
    },
    onSuccess: (_, { id, form }) => { if (!id) form.reset(); return refresh() },
  })
  const remove = useMutation({ mutationFn: (id: number) => api(`/categories/${id}`, 'DELETE'), onSuccess: refresh })

  const row = (category?: Category) => (
    <form key={category?.id ?? 'new'} className="card flex flex-wrap items-end gap-3" onSubmit={(e) => {
      e.preventDefault()
      save.mutate({ id: category?.id, form: e.currentTarget })
    }}>
      <div className="min-w-40 flex-1">
        <Field label={category ? 'Name' : 'New category'}>
          <input name="name" className="input" required maxLength={60} defaultValue={category?.name} />
        </Field>
      </div>
      <Field label="Colour"><input name="color" type="color" className="h-9 w-14" defaultValue={category?.color ?? '#6366f1'} /></Field>
      <div className="w-40">
        <Field label="Monthly budget">
          <input name="monthly_budget" type="number" step="0.01" min="0.01" className="input" defaultValue={category?.monthly_budget ?? ''} />
        </Field>
      </div>
      <button className={category ? 'btn-ghost' : 'btn-primary'} disabled={save.isPending}>{category ? 'Save' : 'Add'}</button>
      {category && (
        <button type="button" className="btn text-red-700" onClick={() => window.confirm(`Delete "${category.name}"?`) && remove.mutate(category.id)}>
          Delete
        </button>
      )}
    </form>
  )

  return (
    <>
      <header className="page-header">
        <div><p className="eyebrow">Planning</p><h1>Categories and budgets</h1><p>Organize spending and set monthly limits.</p></div>
      </header>
      <ErrorNote error={list.error ?? save.error ?? remove.error} />
      {row()}
      {list.data?.data.map(row)}
    </>
  )
}
