'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getSupabase } from '@/lib/supabase'

type AuthState = {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  signIn: async () => ({ error: 'Banco de dados não configurado neste ambiente.' }),
  signUp: async () => ({ error: 'Banco de dados não configurado neste ambiente.' }),
  signOut: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const client = getSupabase()
    if (!client) {
      setLoading(false)
      return
    }
    client.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email: string, password: string) => {
    const client = getSupabase()
    if (!client) return { error: 'Banco de dados não configurado neste ambiente.' }
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) {
      if (error.message === 'Invalid login credentials') return { error: 'E-mail ou senha incorretos.' }
      if (error.message === 'Email not confirmed') return { error: 'Confirme seu e-mail antes de entrar.' }
      return { error: 'Não foi possível entrar. Tente novamente.' }
    }
    return { error: null }
  }

  const signUp = async (email: string, password: string) => {
    const client = getSupabase()
    if (!client) return { error: 'Banco de dados não configurado neste ambiente.' }
    const { error, data } = await client.auth.signUp({ email, password })
    if (error) {
      if (error.message.includes('already registered')) return { error: 'Este e-mail já tem uma conta. Faça login.' }
      if (error.message.includes('Password')) return { error: 'A senha precisa ter pelo menos 6 caracteres.' }
      return { error: 'Não foi possível criar a conta. Tente novamente.' }
    }
    if (!data.session) {
      return { error: 'Conta criada! Confirme seu e-mail e faça login.' }
    }
    return { error: null }
  }

  const signOut = async () => {
    const client = getSupabase()
    if (!client) return
    await client.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
