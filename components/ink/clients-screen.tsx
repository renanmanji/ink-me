'use client';
import { displayEstimateForOrder } from '@/lib/pricing'; import { ArtistWorks } from './artist-works';
'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Building2, CircleCheck, Send } from 'lucide-react'
import { brl } from '@/lib/ink-data'
import { getSupabase, type QuoteRequestRow } from '@/lib/supabase'
import { useAuth } from './auth-context'
import { ScreenIntro } from './screen-intro'

type AdminProfile = { id: string; display_name: string; studio_slug: string | null }

export function ClientsScreen({ focusResponses = false }: { focusResponses?: boolean }) {
  const { user, refreshProfile } = useAuth()
  const [slug, setSlug] = useState('')
  const [admin, setAdmin] = useState<AdminProfile | null>(null)
  const [quotes, setQuotes] = useState<QuoteRequestRow[]>([])
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadQuotes = useCallback(async () => {
    const client = getSupabase()
    if (!client || !user) return
    setLoading(true)
    // Orçamentos do próprio usuário + os das páginas de estúdio a que está vinculado.
    const { data: myLinks } = await client.from('admin_clients').select('admin_id').eq('client_id', user.id)
    const adminIds = (myLinks ?? []).map((link: { admin_id: string }) => link.admin_id)
    let query = client.from('quote_requests').select('*').order('created_at', { ascending: false }).limit(50)
    if (adminIds.length > 0) {
      query = query.or(`user_id.eq.${user.id},admin_id.in.(${adminIds.join(',')})`)
    } else {
      query = query.eq('user_id', user.id)
    }
    const { data, error: fetchError } = await query
    if (fetchError) setError('Não foi possível carregar seus orçamentos.')
    else setQuotes((data as QuoteRequestRow[]) ?? [])
    setLoading(false)
  }, [user])

  useEffect(() => {
    loadQuotes()
  }, [loadQuotes])

  const joinStudio = async (event: FormEvent) => {
    event.preventDefault()
    const client = getSupabase()
    if (!client || !user) return
    setBusy(true)
    setError(null)
    setStatus(null)
    const code = slugifyStub(slug)
    const { data: foundAdmin, error: findError } = await client
      .from('profiles')
      .select('id, display_name, studio_slug')
      .eq('studio_slug', code)
      .maybeSingle()
    if (findError || !foundAdmin) {
      setError('Nenhuma página de estúdio encontrada com esse código.')
      setBusy(false)
      return
    }
    const { error: linkError } = await client
      .from('admin_clients')
      .upsert({ admin_id: foundAdmin.id, client_id: user.id })
    if (linkError) {
      setError('Não foi possível vincular sua conta a esse estúdio.')
      setBusy(false)
      return
    }
    setAdmin(foundAdmin as AdminProfile)
    setStatus(`Você agora acompanha a página de ${foundAdmin.display_name}.`)
    await refreshProfile()
    await loadQuotes()
    setBusy(false)
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ScreenIntro
        eyebrow="ÁREA DO CLIENTE"
        title="Acompanhe seus orçamentos."
        description="Entre com o código da página do seu estúdio para ver os orçamentos registrados."
      />
      {error && (
        <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {status && (
        <div role="status" className="flex items-center gap-2 rounded-lg bg-secondary-fixed px-4 py-3 text-body-sm text-on-secondary-fixed">
          <CircleCheck className="size-4 shrink-0" aria-hidden="true" /> {status}
        </div>
      )}

      <form onSubmit={joinStudio} className="flex flex-col gap-3 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
        <label htmlFor="client-slug" className="flex items-center gap-2 font-mono text-label-sm font-bold uppercase text-primary">
          <Building2 className="size-4" aria-hidden="true" /> Código do estúdio
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="client-slug"
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-body-md text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-fixed"
            placeholder="tinta-viva"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-container px-6 py-3 font-mono text-label-md font-bold uppercase tracking-wider text-on-primary shadow-md transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
          >
            <Send className="size-4" aria-hidden="true" /> {busy ? 'Buscando…' : 'Vincular'}
          </button>
        </div>
        {admin && (
          <span className="text-body-sm text-on-surface-variant">
            Conectado à página de <strong>{admin.display_name}</strong>.
          </span>
        )}
      </form>

      <section className="flex flex-col gap-2" aria-label="{focusResponses ? 'Respostas recebidas' : 'Orçamentos recebidos'}">
        {admin ? <ArtistWorks artistId={admin.id} /> : null}<h2 className="font-mono text-label-md font-bold uppercase text-on-surface-variant">{focusResponses ? 'Respostas recebidas' : 'Orçamentos recebidos'}</h2>
        {loading ? (
          <div className="h-16 animate-pulse rounded-xl bg-surface-container-lowest" />
        ) : quotes.length === 0 ? (
          <p className="rounded-xl bg-surface-container-low p-4 text-body-sm text-on-surface-variant">
            Nenhum orçamento ainda. Gere uma ficha na tela Orçar para começar — as respostas do tatuador aparecem aqui.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {quotes.map((quote) => (
              <li key={quote.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface-container-lowest p-4 shadow-sm">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-serif text-headline-sm font-semibold text-on-surface">
                    {quote.style} · {quote.place}
                  </span>
                  <span className="font-mono text-label-sm text-on-surface-variant">
                    {new Date(quote.created_at).toLocaleDateString('pt-BR')} · ~{quote.hours}h · {quote.status ?? 'Enviada'}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-label-md font-bold text-primary">
                  {quote.needs_in_person ? 'Orçamento presencial necessário' : quote.artist_final_value ? brl(quote.artist_final_value) : quote.estimate_min !== null && quote.estimate_max !== null ? brl(displayEstimateForOrder(quote).min) + ' — ' + brl(displayEstimateForOrder(quote).max) : 'Avaliação manual'}<span className="block text-label-sm font-semibold text-on-surface-variant">{quote.status === 'Respondida' ? 'Resposta do tatuador recebida' : 'Aguardando resposta do tatuador'}</span>{quote.artist_response ? <span className="mt-2 block rounded-xl bg-surface-container-low px-3 py-2 text-body-md text-on-surface">{quote.artist_response}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function slugifyStub(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '')
}
