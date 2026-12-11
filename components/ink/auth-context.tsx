'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getSupabase } from '@/lib/supabase'

export type Profile = {
  id: string
  role: 'admin' | 'cliente'
  display_name: string
  studio_slug: string | null
}

type AuthState = {
  user: User | null
  profile: Profile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  resendConfirmation: (email: string) => Promise<{ error: string | null }>; resetPassword: (email: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string, role: 'admin' | 'cliente', displayName: string, studioSlug: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthState>({
  user: null,
  profile: null,
  loading: true,
  signIn: async () => ({ error: 'Banco de dados não configurado neste ambiente.' }),
  resendConfirmation: async () => ({ error: 'Banco de dados não configurado neste ambiente.' }), resetPassword: async () => ({ error: 'Banco de dados não configurado neste ambiente.' }),
  signUp: async () => ({ error: 'Banco de dados não configurado neste ambiente.' }),
  signOut: async () => {},
  refreshProfile: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = async (currentSession: Session | null) => {
    const client = getSupabase()
    if (!client || !currentSession) {
      setProfile(null)
      return
    }
    const { data } = await client.from('profiles').select('*').eq('id', currentSession.user.id).maybeSingle()
    if (data) {
      setProfile(data as Profile)
      return
    }
    // Trigger pode não ter rodado (usuário criado antes da migration): cria agora.
    const insert = await client
      .from('profiles')
      .insert({ id: currentSession.user.id, role: 'cliente', display_name: currentSession.user.email?.split('@')[0] ?? '' })
      .select()
      .maybeSingle()
    setProfile((insert.data as Profile) ?? null)
  }

  const refreshProfile = async () => {
    await loadProfile(session)
  }

  useEffect(() => {
    const client = getSupabase()
    if (!client) {
      setLoading(false)
      return
    }
    client.auth.getSession().then(({ data }) => {
      setSession(data.session)
      loadProfile(data.session).finally(() => setLoading(false))
    })
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      loadProfile(nextSession)
    })
    return () => subscription.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const signIn = async (email: string, password: string) => {
    const client = getSupabase()
    if (!client) return { error: 'Banco de dados não configurado neste ambiente.' }
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) {
      if (error.message === 'Invalid login credentials') return { error: 'E-mail ou senha incorretos.' }
      if (error.message === 'Email not confirmed') return { error: 'Confirme seu e-mail antes de entrar. Reenviamos o link — verifique sua caixa de entrada.' }
      return { error: 'Não foi possível entrar. Tente novamente.' }
    }
    return { error: null }
  }

  const signUp = async (email: string, password: string, role: 'admin' | 'cliente', displayName: string, studioSlug: string) => {
    const client = getSupabase()
    if (!client) return { error: 'Banco de dados não configurado neste ambiente.' }
    const { error, data } = await client.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    })
    if (error) {
      if (error.message.includes('already registered')) return { error: 'Este e-mail já tem uma conta. Faça login.' }
      if (error.message.toLowerCase().includes('password')) return { error: 'A senha precisa ter pelo menos 6 caracteres.' }
      return { error: 'Não foi possível criar a conta. Tente novamente.' }
    }
    if (data.session && data.user) {
      const slug = role === 'admin' && studioSlug.trim() ? studioSlug.trim().toLowerCase() : null
      await client.from('profiles').upsert({ id: data.user.id, role, display_name: displayName, studio_slug: slug })
    }
    if (!data.session) {
      return { error: 'Conta criada! Confirme seu e-mail e faça login.' }
    }
    return { error: null }
  }

  const resendConfirmation = async (email: string) => {
    const client = getSupabase()
    if (!client) return { error: 'Banco de dados não configurado neste ambiente.' }
    const { error: resendError } = await client.auth.resend({ type: 'signup', email })
    if (resendError) {
      if (resendError.message.toLowerCase().includes('rate')) return { error: 'Aguarde um minuto antes de reenviar o e-mail.' }
      return { error: 'Não foi possível reenviar o e-mail de confirmação.' }
    }
    return { error: null }
  }

  const resetPassword = async (email: string) => { const client = getSupabase(); if (!client) return { error: 'Banco de dados não configurado neste ambiente.' }; const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/auth/redefinir-senha` }); if (error) return { error: 'Não foi possível enviar o link de recuperação. Tente novamente.' }; return { error: null }; }; const signOut = async () => {
    const client = getSupabase()
    if (!client) return
    await client.auth.signOut()
    setProfile(null)
  }

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, profile, loading, signIn, signUp, signOut, resendConfirmation, resetPassword, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
