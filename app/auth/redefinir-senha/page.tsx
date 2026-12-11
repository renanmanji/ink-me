'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { KeyRound } from 'lucide-react'
import { getSupabase } from '@/lib/supabase'

const inputClass =
  'w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none'

export default function RedefinirSenhaPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [hasSession, setHasSession] = useState<boolean | null>(null)

  useEffect(() => {
    let cancelled = false
    async function resolveRecoverySession() {
      const supabase = getSupabase()
      if (!supabase) {
        if (!cancelled) setHasSession(false)
        return
      }
      try {
        const params = new URLSearchParams(window.location.search)
        const code = params.get('code')
        const tokenHash = params.get('token_hash')
        const type = params.get('type')
        const hash = new URLSearchParams(window.location.hash.slice(1))
        const accessToken = hash.get('access_token')
        const refreshToken = hash.get('refresh_token')
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) throw error
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as 'recovery' | 'email',
          })
          if (error) throw error
        } else if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          if (error) throw error
        }
        const { data } = await supabase.auth.getSession()
        if (!cancelled) setHasSession(Boolean(data.session))
      } catch {
        if (!cancelled) setHasSession(false)
      }
    }
    resolveRecoverySession()
    return () => {
      cancelled = true
    }
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (password.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.')
      return
    }
    const supabase = getSupabase()
    if (!supabase) {
      setError('Banco de dados não configurado neste ambiente.')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) {
      setError(
        `Não foi possível alterar a senha (${error.message}). Peça um novo link de recuperação na tela de login.`
      )
      return
    }
    setNotice('Senha alterada com sucesso! Você já pode entrar com a nova senha.')
    window.setTimeout(() => router.replace('/'), 2000)
  }

  if (hasSession === null) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <p role="status">Verificando o link de recuperação...</p>
      </main>
    )
  }

  if (!hasSession) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="flex w-full max-w-md flex-col gap-4 rounded-xl bg-surface-container-lowest p-6 text-center">
          <h1 className="font-serif text-headline-lg font-semibold text-on-surface">Link inválido ou expirado</h1>
          <p className="text-body-md leading-relaxed text-on-surface-variant">
            Não encontramos uma sessão válida de recuperação de senha. Volte à tela de login e peça um novo link de
            recuperação.
          </p>
          <Link href="/" className="font-bold text-primary underline underline-offset-4">
            Voltar para o login
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-container text-on-primary-container">
            <KeyRound className="size-7" aria-hidden="true" />
          </span>
          <h1 className="font-serif text-headline-lg font-semibold text-on-surface">Redefinir senha</h1>
          <p className="max-w-sm text-body-md leading-relaxed text-on-surface-variant">
            Crie uma nova senha para a sua conta.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-6">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-password" className="font-mono text-label-sm font-bold uppercase text-primary">
              Nova senha
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder="Mínimo de 6 caracteres"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-password" className="font-mono text-label-sm font-bold uppercase text-primary">
              Confirmar nova senha
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
              placeholder="Repita a nova senha"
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
            className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-container px-6 py-3 font-bold text-on-primary-container disabled:opacity-60"
          >
            {busy ? 'Aguarde…' : 'Alterar senha'}
          </button>
        </form>
        <p className="text-center text-body-sm text-on-surface-variant">
          Lembrou a senha?{' '}
          <Link href="/" className="font-bold text-primary underline underline-offset-4">
            Voltar para o login
          </Link>
        </p>
      </div>
    </main>
  )
}
