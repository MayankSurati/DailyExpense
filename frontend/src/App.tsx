import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import { ErrorNote } from './components/ui'
import { token } from './lib/api'
import { SessionProvider, useSessionQuery } from './lib/auth'
import Auth from './pages/Auth'
import Billing from './pages/Billing'
import Categories from './pages/Categories'
import Dashboard from './pages/Dashboard'
import Expenses from './pages/Expenses'

function Protected() {
  const { data, error } = useSessionQuery()
  if (!token.get()) return <Navigate to="/login" replace />
  if (error) return <div className="p-6"><ErrorNote error={error} /></div>
  if (!data) return <p className="p-6 text-slate-500">Loading…</p>
  return <SessionProvider value={data}><Layout /></SessionProvider>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Auth key="login" mode="login" />} />
      <Route path="/register" element={<Auth key="register" mode="register" />} />
      <Route element={<Protected />}>
        <Route index element={<Dashboard />} />
        <Route path="expenses" element={<Expenses />} />
        <Route path="categories" element={<Categories />} />
        <Route path="billing" element={<Billing />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
