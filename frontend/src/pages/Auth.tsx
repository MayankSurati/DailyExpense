import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { ErrorNote, Field } from '../components/ui'
import { useAuthActions } from '../lib/auth'

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register'
  const navigate = useNavigate()
  const { signIn } = useAuthActions()
  const submit = useMutation({
    mutationFn: (body: Record<string, string>) => signIn(`/${mode}`, body),
    onSuccess: () => navigate('/'),
  })

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="auth-brand"><div className="brand-mark">K</div><strong>Kharcha</strong></div>
        <div className="auth-copy">
          <p className="eyebrow">Simple expense tracking</p>
          <h2>Know where your money goes.</h2>
          <p>One calm place to track spending, set budgets, and understand your month.</p>
        </div>
        <div className="auth-pattern" />
      </section>
      <section className="auth-panel">
        <form className="auth-form" onSubmit={(e) => {
          e.preventDefault()
          submit.mutate(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>)
        }}>
          <div className="auth-heading">
            <p className="eyebrow">Welcome to Kharcha</p>
            <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
            <p>{registering ? 'Start tracking your everyday spending.' : 'Sign in to continue to your workspace.'}</p>
          </div>
          {registering && <>
            <Field label="Your name"><input name="name" className="input" required autoComplete="name" /></Field>
            <Field label="Workspace name"><input name="workspace_name" className="input" required placeholder="My home" /></Field>
          </>}
          <Field label="Email"><input name="email" type="email" className="input" required autoComplete="email" /></Field>
          <Field label="Password">
            <input name="password" type="password" className="input" required minLength={8}
              autoComplete={registering ? 'new-password' : 'current-password'} />
          </Field>
          {registering && (
            <Field label="Confirm password">
              <input name="password_confirmation" type="password" className="input" required autoComplete="new-password" />
            </Field>
          )}
          <ErrorNote error={submit.error} />
          <button className="btn-primary w-full" disabled={submit.isPending}>{registering ? 'Create account' : 'Sign in'}</button>
          <p className="auth-switch">
            {registering ? 'Already have an account? ' : 'New here? '}
            <Link to={registering ? '/login' : '/register'}>
              {registering ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </form>
      </section>
    </main>
  )
}
