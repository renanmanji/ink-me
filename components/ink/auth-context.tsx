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

export type AuthState = {
  user: User | null
  profile: Profile | null
  loading: boolean
  emailConfirmed: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  resendConfirmation: (email: string) => Promise<{ error: string | null }>
  signUp: (
    email: string,
    password: string,
    role: 'admin' | 'cliente',
    displayName: string,
    studioSlug: string,
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const notConfigured = 'Banco de dados não configurado neste ambiente.'

const AuthContext = createContext<AuthState>({
  user: null,
  profile: null,
  loading: true,
  emailConfirmed: true,
  signIn: async () => ({ error: notConfigured }),
  resendConfirmation: async () => ({ error: notConfigured }),
  signUp: async () => ({ error: notConfigured, needsConfirmation: false }),
  signOut: async () => {},
  refreshProfile: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [emailConfirmed, setEmailConfirmed] = useState(true)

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
      .insert({ display_name: currentSession.user.email?.split('@')[0] ?? '' })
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
      const confirmed = data.session?.user.email_confirmed_at != null
      setEmailConfirmed(confirmed)
      loadProfile(data.session).finally(() => setLoading(false))
    })
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'USER_UPDATED' || event === 'SIGNED_IN') {
        setEmailConfirmed(nextSession?.user.email_confirmed_at != null)
      }
      setSession(nextSession)
      void loadProfile(nextSession)
    })
    return () => subscription.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const signIn = async (email: string, password: string) => {
    const client = getSupabase()
    if (!client) return { error: notConfigured }
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) {
      if (error.message === 'Invalid login credentials') return { error: 'E-mail ou senha incorretos.' }
      if (error.message === 'Email not confirmed') return { error: 'Confirme seu e-mail antes de entrar. Reenvie o link abaixo.' }
      return { error: 'Não foi possível entrar. Tente novamente.' }
    }
    return { error: null }
  }

  const signUp = async (
    email: string,
    password: string,
    role: 'admin' | 'cliente',
    displayName: string,
    studioSlug: string,
  ) => {
    const client = getSupabase()
    if (!client) return { error: notConfigured, needsConfirmation: false }
    const { error, data } = await client.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    })
    if (error) {
      if (error.message.includes('already registered')) return { error: 'Este e-mail já tem uma conta. Faça login.', needsConfirmation: false }
      if (error.message.toLowerCase().includes('password')) return { error: 'A senha precisa ter pelo menos 6 caracteres.', needsConfirmation: false }
      return { error: 'Não foi possível criar a conta. Tente novamente.', needsConfirmation: false }
    }
    if (!data.user) return { error: 'Não foi possível criar a conta. Tente novamente.', needsConfirmation: false }
    const slug = role === 'admin' && studioSlug.trim() ? studioSlug.trim().toLowerCase() : null
    const { error: profileError } = await client.rpc('create_my_profile', {
      p_role: role,
      p_display_name: displayName,
      p_studio_slug: slug,
    })
    if (profileError) {
      const taken = profileError.message.toLowerCase().includes('taken')
      return { error: taken ? 'Esse código de página já está em uso. Escolha outro.' : 'Conta criada, mas não foi possível salvar o perfil. Tente entrar.', needsConfirmation: false }
    }
    if (!data.session) {
      return { error: null, needsConfirmation: true }
    }
    return { error: null, needsConfirmation: false }
  }

  const resendConfirmation = async (email: string) => {
    const client = getSupabase()
    if (!client) return { error: notConfigured }
    const { error: resendError } = await client.auth.resend({ type: 'signup', email })
    if (resendError) {
      if (resendError.message.toLowerCase().includes('rate')) return { error: 'Aguarde um minuto antes de reenviar o e-mail.' }
      return { error: 'Não foi possível reenviar o e-mail de confirmação.' }
    }
    return { error: null }
  }

  const signOut = async () => {
    const client = getSupabase()
    if (!client) return
    await client.auth.signOut()
    setProfile(null)
  }

  return (
    <AuthContext.Provider
      value={{ user: session?.user ?? null, profile, loading, emailConfirmed, signIn, signUp, signOut, resendConfirmation, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
