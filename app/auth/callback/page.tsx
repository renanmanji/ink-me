'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'

function AuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState('Confirmando seu e-mail...')

  useEffect(() => {
    async function confirm() {
      const code = searchParams.get('code')
      const tokenHash = searchParams.get('token_hash')
      const type = searchParams.get('type')
      const next = searchParams.get('next') || '/'

      const hash = window.location.hash.slice(1)
      const hashParams = new URLSearchParams(hash)
      const hashType = hashParams.get('type')
      const effectiveType = type || hashType
      const recovery = effectiveType === 'recovery' || next === '/auth/redefinir-senha'

      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) throw error
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as 'recovery' | 'email',
          })
          if (error) throw error
        } else if (hashParams.get('access_token')) {
          // Fluxo implícito: o cliente Supabase detecta a sessão na URL automaticamente.
          const { data } = await supabase.auth.getSession()
          if (!data.session) throw new Error('Sessão de recuperação não encontrada.')
        } else {
          setStatus(
            recovery
              ? 'Link de recuperação inválido ou expirado.'
              : 'Link de confirmação inválido ou expirado.'
          )
          return
        }

        // Aguarda a confirmação da sessão antes de redirecionar, para que a
        // página de destino receba a sessão de recuperação já válida.
        const { data } = await supabase.auth.getSession()
        if (!data.session) {
          throw new Error('Sessão não confirmada após validar o link.')
        }
        router.replace(next)
      } catch {
        setStatus(
          recovery
            ? 'Não foi possível validar o link de recuperação. O link pode ter expirado; peça um novo link na tela de login.'
            : 'Não foi possível confirmar seu e-mail. O link pode ter expirado; peça um novo link na tela de login.'
        )
      }
    }
    confirm()
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
