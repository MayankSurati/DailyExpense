export type Session = {
  user: { id: number; name: string; email: string }
  workspace: { name: string; plan: 'free' | 'pro'; currency: string }
}
export type Category = { id: number; name: string; color: string; monthly_budget: number | null }
export type Expense = {
  id: number
  title: string
  amount: number
  spent_on: string
  payment_method: 'cash' | 'upi' | 'card' | 'bank'
  notes: string | null
  category: { id: number; name: string; color: string }
}
export type Page<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number } }
export type Dashboard = {
  month: string
  total: number
  previous_total: number
  count: number
  daily: { date: string; total: number }[]
  categories: { id: number; name: string; color: string; total: number; budget: number | null }[]
}
export type Billing = {
  current: 'free' | 'pro'
  used_this_month: number
  demo_switching: boolean
  plans: Record<string, { name: string; price: number; expenses_per_month: number | null; csv_export: boolean }>
}
