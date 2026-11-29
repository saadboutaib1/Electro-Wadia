import { useQueryClient } from '@tanstack/react-query'
import { FlaskConicalIcon, LockIcon } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { BrandLogo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { Alert, Spinner } from '@/components/ui/feedback'
import { Field, Input } from '@/components/ui/input'
import { AuthError, getAdmin } from '@/data'
import { useAdminSession } from '../use-admin'

function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="bg-hero grid min-h-dvh place-items-center p-4">
      <div className="bg-card shadow-lift w-full max-w-md rounded-3xl p-7 sm:p-9">
        <BrandLogo homeLink className="mb-6 w-48 sm:w-56" />
        <h1 className="text-xl font-extrabold">{title}</h1>
        {subtitle && <p className="text-muted-foreground mt-1 text-sm">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

export function LoginPage({ demoAvailable }: { demoAvailable: boolean }) {
  const { t } = useTranslation('admin')
  const qc = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const { session } = useAdminSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'

  if (session) return <Navigate to={from} replace />

  const done = async () => {
    await qc.invalidateQueries({ queryKey: ['admin', 'session'] })
    navigate(from, { replace: true })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await (await getAdmin()).signIn(email.trim(), password)
      await done()
    } catch (err) {
      setError(
        err instanceof AuthError && err.code === 'not_authorized'
          ? t('auth.notAuthorized')
          : t('auth.invalid'),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title={t('auth.title')} subtitle={t('auth.subtitle')}>
      {demoAvailable ? (
        <div className="space-y-4">
          <Alert tone="warning" icon={FlaskConicalIcon}>
            <strong className="block">{t('auth.demoTitle')}</strong>
            {t('auth.demoText')}
          </Alert>
          <Button
            size="lg"
            className="w-full"
            onClick={async () => {
              await (await getAdmin()).signInDemo()
              await done()
            }}
          >
            {t('auth.demoEnter')}
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {error && (
            <Alert tone="danger" icon={LockIcon}>
              {error}
            </Alert>
          )}
          <Field label={t('auth.email')} htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
            />
          </Field>
          <Field label={t('auth.password')} htmlFor="password">
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" disabled={busy || !email || !password}>
            {busy && <Spinner />}
            {busy ? t('auth.signingIn') : t('auth.signIn')}
          </Button>
          <Link to="/admin/mot-de-passe" className="text-primary block text-center text-sm hover:underline">
            {t('auth.forgot')}
          </Link>
        </form>
      )}
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const { t } = useTranslation('admin')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  return (
    <AuthShell title={t('auth.resetTitle')} subtitle={t('auth.resetText')}>
      {sent ? (
        <Alert tone="success">{t('auth.resetSent')}</Alert>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            try {
              await (
                await getAdmin()
              ).requestPasswordReset(email.trim(), `${window.location.origin}/admin/nouveau-mot-de-passe`)
            } finally {
              // Same message whether or not the account exists (no account enumeration).
              setSent(true)
              setBusy(false)
            }
          }}
        >
          <Field label={t('auth.email')} htmlFor="reset-email">
            <Input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" disabled={busy || !email}>
            {t('auth.resetSend')}
          </Button>
        </form>
      )}
      <Link to="/admin/connexion" className="text-primary mt-4 block text-center text-sm hover:underline">
        {t('auth.backToLogin')}
      </Link>
    </AuthShell>
  )
}

export function UpdatePasswordPage() {
  const { t } = useTranslation('admin')
  const navigate = useNavigate()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  return (
    <AuthShell title={t('auth.newPassword')} subtitle={t('auth.passwordRules')}>
      {ok ? (
        <Alert tone="success">{t('auth.passwordUpdated')}</Alert>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            if (pw.length < 12) return setError(t('auth.passwordRules'))
            if (pw !== pw2) return setError(t('auth.passwordMismatch'))
            try {
              await (await getAdmin()).updatePassword(pw)
              setOk(true)
              setTimeout(() => navigate('/admin'), 1500)
            } catch (err) {
              setError(err instanceof Error ? err.message : t('toast.error'))
            }
          }}
        >
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label={t('auth.newPassword')} htmlFor="pw">
            <Input
              id="pw"
              type="password"
              autoComplete="new-password"
              minLength={12}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              dir="ltr"
            />
          </Field>
          <Field label={t('auth.newPasswordConfirm')} htmlFor="pw2">
            <Input
              id="pw2"
              type="password"
              autoComplete="new-password"
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
              dir="ltr"
            />
          </Field>
          <Button type="submit" size="lg" className="w-full">
            {t('auth.updatePassword')}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
