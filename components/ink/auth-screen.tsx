'use client'

import { useState, type FormEvent } from 'react'
import { Feather, LogIn, TriangleAlert, UserPlus } from 'lucide-react'
import { useAuth } from './auth-context'
import { getSupabase } from '@/lib/supabase'

const inputClass =
  'w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-body-md text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-fixed'

export function AuthScreen() {
  const { signIn, signUp } = useAuth()
  const dbReady = getSupabase() !== null
  const [mode, setMode] = useState<'login' | 'cadastro'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    const result = mode === 'login' ? await signIn(email, password) : await signUp(email, password)
    if (result.error) setError(result.error)
    if (mode === 'cadastro' && !result.error) setNotice('Conta criada! Bem-vindo(a) ao seu caderno de tattoos.')
    setBusy(false)
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-container text-on-primary shadow-md">
          <Feather className="size-7" aria-hidden="true" />
        </span>
        <h1 className="font-serif text-headline-lg font-semibold text-on-surface">
          {mode === 'login' ? 'Bem-vindo(a) de volta' : 'Crie seu caderno'}
        </h1>
        <p className="max-w-sm text-body-md leading-relaxed text-on-surface-variant">
          {mode === 'login'
            ? 'Entre para acessar seus projetos de tatuagem guardados.'
            : 'Crie uma conta para guardar suas ideias com segurança.'}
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
