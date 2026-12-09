'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Feather, KeyRound, LogIn, MailCheck, Send, TriangleAlert, UserPlus } from 'lucide-react'
import { useAuth } from './auth-context'
import { getSupabase } from '@/lib/supabase'

const inputClass =
  'w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-body-md text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-fixed'

const RESEND_SECONDS = 60

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

export function AuthScreen() {
  const { signIn, signUp, resendConfirmation } = useAuth()
  const dbReady = getSupabase() !== null
  const [mode, setMode] = useState<'login' | 'cadastro'>('login')
  const [role, setRole] = useState<'admin' | 'cliente'>('admin')
  const [displayName, setDisplayName] = useState('')
  const [studioSlug, setStudioSlug] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  const [resendIn, setResendIn] = useState(0)
  const timer = useRef<ReturnType<typeof setInterval>>(null)

  useEffect(() => {
    if (resendIn <= 0) {
      if (timer.current) clearInterval(timer.current)
      return
    }
    timer.current = setInterval(() => setResendIn((current) => current - 1), 1000)
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [resendIn])

  const startResendCooldown = () => setResendIn(RESEND_SECONDS)

  const handleResend = async () => {
    if (!pendingEmail || resendIn > 0) return
    setError(null)
    const result = await resendConfirmation(pendingEmail)
    if (result.error) {
      setError(result.error)
      if (result.error.startsWith('Aguarde')) startResendCooldown()
      return
    }
    setNotice('Reenviamos o link de confirmação. Verifique a caixa de entrada e o spam.')
    startResendCooldown()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    if (mode === 'login') {
      const result = await signIn(email, password)
      if (result.error) {
        setError(result.error)
        if (result.error.startsWith('Confirme seu e-mail')) {
          setPendingEmail(email)
          startResendCooldown()
        }
      }
    } else {
      if (role === 'admin' && !slugify(studioSlug)) {
        setError('Escolha um nome para a página do seu estúdio.')
        setBusy(false)
        return
      }
      const result = await signUp(email, password, role, displayName || email.split('@')[0], slugify(studioSlug))
      if (result.error) setError(result.error)
      else if (result.needsConfirmation) {
        setPendingEmail(email)
        startResendCooldown()
        setNotice('Enviamos um link de confirmação para o seu e-mail.')
      } else {
        setNotice(role === 'admin' ? 'Conta criada! Sua página de estúdio está pronta.' : 'Conta criada! Bem-vindo(a).')
      }
    }
    setBusy(false)
  }

  // Estado "aguardando confirmação do e-mail": substitui o formulário.
  if (pendingEmail) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed shadow-md">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <h1 className="font-serif text-headline-lg font-semibold text-on-surface">Aguardando confirmação do e-mail</h1>
          <p className="max-w-sm text-body-md leading-relaxed text-on-surface-variant">
            Enviamos um link de confirmação para <strong className="text-on-surface">{pendingEmail}</strong>. Abra o
            link para ativar a conta e faça login em seguida.
          </p>
        </div>
        {error && (
          <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-error-container">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="rounded-lg bg-secondary-fixed px-4 py-3 text-body-sm text-on-secondary-fixed">
            {notice}
          </div>
        )}
        <div className="flex flex-col gap-3 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
          <button
            type="button"
            onClick={handleResend}
            disabled={resendIn > 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-container px-6 py-3.5 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95 disabled:opacity-50"
          >
            <Send className="size-5" aria-hidden="true" />
            {resendIn > 0 ? `Reenviar confirmação (${resendIn}s)` : 'Reenviar confirmação'}
          </button>
          <p className="text-body-sm text-on-surface-variant">
            O link expira em algumas horas. Se o que recebeu parou de funcionar, use o botão acima para pedir um novo —
            o e-mail antigo perde a validade.
          </p>
          <button
            type="button"
            onClick={() => {
              setPendingEmail(null)
              setError(null)
              setNotice(null)
              setMode('login')
            }}
            className="self-start rounded-lg px-3 py-2 font-mono text-label-md uppercase text-on-surface-variant transition-colors hover:bg-surface-container"
          >
            Voltar ao login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-container text-on-primary shadow-md">
          <Feather className="size-7" aria-hidden="true" />
        </span>
        <h1 className="font-serif text-headline-lg font-semibold text-on-surface">
          {mode === 'login' ? 'Bem-vindo(a) de volta' : 'Crie sua conta'}
        </h1>
        <p className="max-w-sm text-body-md leading-relaxed text-on-surface-variant">
          {mode === 'login'
            ? 'Entre para acessar seus projetos de tatuagem guardados.'
            : role === 'admin'
              ? 'Tatuadores gerenciam a própria página e as regras de orçamento.'
              : 'Clientes criam ideias, reunem referências e pedem orçamentos.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
        {!dbReady && (
          <div role="alert" className="flex items-start gap-2 rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-error-container">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              O banco de dados não está conectado a este projeto agora. Conecte o Supabase nas configurações do
              projeto (ou publique novamente) para que o login e o cadastro funcionem.
            </span>
          </div>
        )}
        {mode === 'cadastro' && (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="font-mono text-label-sm font-bold uppercase text-primary">Tipo de conta</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: 'admin', label: 'Tatuador', hint: 'ADM · tenho um estúdio' },
                  { value: 'cliente', label: 'Cliente', hint: 'Quero orçamentos' },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRole(option.value)}
                  aria-pressed={role === option.value}
                  className={`flex flex-col rounded-lg border-2 px-3 py-2.5 text-left transition-all ${
                    role === option.value
                      ? 'border-primary bg-primary-fixed/40'
                      : 'border-outline-variant/50 hover:border-outline'
                  }`}
                >
                  <span className="font-mono text-label-md font-bold uppercase text-on-surface">{option.label}</span>
                  <span className="text-body-sm text-on-surface-variant">{option.hint}</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {mode === 'cadastro' && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-name" className="font-mono text-label-sm font-bold uppercase text-primary">
              Seu nome {role === 'admin' ? '(ou do estúdio)' : ''}
            </label>
            <input
              id="auth-name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputClass}
              placeholder={role === 'admin' ? 'Studio Tinta Viva' : 'Marina Costa'}
            />
          </div>
        )}
        {mode === 'cadastro' && role === 'admin' && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-slug" className="font-mono text-label-sm font-bold uppercase text-primary">
              Código da sua página (seus clientes usam)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="auth-slug"
                required
                value={studioSlug}
                onChange={(e) => setStudioSlug(slugify(e.target.value))}
                className={inputClass}
                placeholder="tinta-viva"
              />
              <span className="shrink-0 font-mono text-label-sm text-outline">.inkme.app</span>
            </div>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-email" className="font-mono text-label-sm font-bold uppercase text-primary">
            E-mail
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="voce@email.com"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-password" className="font-mono text-label-sm font-bold uppercase text-primary">
            Senha
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            placeholder="Mínimo de 6 caracteres"
          />
        </div>
        {error && (
          <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-error-container">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="rounded-lg bg-secondary-fixed px-4 py-3 text-body-sm text-on-secondary-fixed">
            {notice}
          </div>
        )}
        <button
          type="submit"
          disabled={busy}
          className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-container px-6 py-3.5 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95 disabled:opacity-50"
        >
          {mode === 'login' ? <LogIn className="size-5" aria-hidden="true" /> : <UserPlus className="size-5" aria-hidden="true" />}
          {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
        </button>
        {mode === 'login' && (
          <a
            href="#"
            onClick={(event) => event.preventDefault()}
            className="self-center font-mono text-label-sm uppercase text-on-surface-variant underline underline-offset-4"
            title="Redefinição de senha por e-mail será ativada em produção"
          >
            <span className="inline-flex items-center gap-1">
              <KeyRound className="size-3.5" aria-hidden="true" /> Esqueci minha senha
            </span>
          </a>
        )}
      </form>

      <p className="text-center text-body-sm text-on-surface-variant">
        {mode === 'login' ? 'Ainda não tem conta? ' : 'Já tem uma conta? '}
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'cadastro' : 'login')
            setError(null)
            setNotice(null)
          }}
          className="font-bold text-primary underline underline-offset-4"
        >
          {mode === 'login' ? 'Cadastre-se' : 'Faça login'}
        </button>
      </p>
    </div>
  )
}
