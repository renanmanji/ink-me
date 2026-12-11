'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { getSupabase } from '@/lib/supabase'

function AuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState('Confirmando seu e-mail...')

  useEffect(() => {
    async function confirm() {
      const supabase = getSupabase()
      if (!supabase) {
        setStatus('Banco de dados não configurado neste ambiente.')
        return
      }
      const next = searchParams.get('next') || '/'
      const code = searchParams.get('code')
      const tokenHash = searchParams.get('token_hash')
      const type = searchParams.get('type')
      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) throw error
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as 'email' })
          if (error) throw error
        } else {
          setStatus('Link de confirmação inválido ou expirado.')
          return
        }
        router.replace(next)
      } catch {
        setStatus('Não foi possível confirmar seu e-mail. O link pode ter expirado; peça um novo link na tela de login.')
      }
    }
    confirm()
  }, [router, searchParams])

  return <p role="status">{status}</p>
}

export default function AuthCallbackPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Suspense fallback={<p role="status">Confirmando seu e-mail...</p>}>
        <AuthCallbackContent />
      </Suspense>
    </main>
  )
}
