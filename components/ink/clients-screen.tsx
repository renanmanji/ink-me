'use client';
import { displayEstimateForOrder } from '@/lib/pricing'; import { ArtistWorks } from './artist-works';


import {useCallback, useEffect, useState, type FormEvent, useRef } from 'react';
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
  const [selectedQuote, setSelectedQuote] = useState<QuoteRequestRow | null>(null);
  const pendingCodeRef = useRef(false);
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

  const joinStudio = async (rawCode?: string) => {
    const code = normalizeStudioCode(rawCode ?? slug);
    if (!code) {
      setError('Digite o código do estúdio do seu tatuador.');
      return;
    }
    if (!user) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const client = getSupabase();
      if (!client) throw new Error('Supabase não configurado');
      const { data: admins, error: findError } = await client
        .from('profiles')
        .select('id, display_name, studio_slug')
        .eq('role', 'admin')
        .not('studio_slug', 'is', null);
      if (findError) throw findError;
      const foundAdmin = (admins ?? []).find((a) => {
        const stored = normalizeStudioCode(a.studio_slug ?? '');
        return stored === code || stored.replace(/[-_]/g, '') === code.replace(/[-_]/g, '');
      });
      if (!foundAdmin) {
        try { localStorage.removeItem('inkme:pendingStudioCode'); } catch {}
        setError('Código não encontrado. Confira o código do estúdio com o seu tatuador e tente de novo.');
        return;
      }
      // INSERT simples (sem upsert): o upsert exigia permissão de UPDATE em
      // admin_clients, que não existe nas políticas — por isso o vínculo
      // sempre falhava. Duplicado (23505) conta como já conectado.
      const { error: linkError } = await client
        .from('admin_clients')
        .insert({ admin_id: foundAdmin.id, client_id: user.id });
      if (linkError && linkError.code !== '23505') throw linkError;
      try { localStorage.removeItem('inkme:pendingStudioCode'); } catch {}
      setAdmin(foundAdmin);
      setSlug('');
      setStatus('Você está conectado ao estúdio de ' + (foundAdmin.display_name || 'seu tatuador') + '.');
      await loadQuotes();
    } catch (err) {
      console.error('Erro ao conectar pelo código do estúdio', err);
      setError('Não foi possível conectar agora. Confira sua internet e tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  // Código informado no cadastro: conecta automaticamente após o login.
  useEffect(() => {
    if (pendingCodeRef.current || !user || admin) return;
    let pending = '';
    try { pending = localStorage.getItem('inkme:pendingStudioCode') ?? ''; } catch {}
    if (!pending.trim()) return;
    pendingCodeRef.current = true;
    setSlug(pending);
    void joinStudio(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, admin]);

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

      <form onSubmit={(event) => { event.preventDefault(); void joinStudio(); }} className="flex flex-col gap-3 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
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

        {selectedQuote && (
          <div className="relative z-10 mb-4 rounded-2xl border border-[#8a6d3b] bg-[#171310] p-4">
            <button type="button" onClick={() => setSelectedQuote(null)} className="mb-3 cursor-pointer rounded-full border border-[#8a6d3b] px-4 py-2 text-sm text-[#e8dcc3]">← Voltar</button>
            <p className="text-xs uppercase tracking-wide text-[#b8a888]">{statusLabel(selectedQuote.status)} · {new Date(selectedQuote.created_at).toLocaleDateString('pt-BR')}</p>
            <h3 className="mt-1 text-lg font-semibold text-[#f3ead8]">{selectedQuote.style || 'Orçamento'}</h3>
            <p className="mt-1 text-sm text-[#d8cbb8]">{[selectedQuote.color, selectedQuote.place, selectedQuote.size ? selectedQuote.size + ' cm' : null].filter(Boolean).join(' · ')}</p>
            <p className="mt-3 text-base font-semibold text-[#e8c87a]">{priceLabel(selectedQuote)}</p>
            {selectedQuote.needs_in_person ? <p className="mt-1 text-sm text-[#d8cbb8]">Orçamento presencial: o valor final é definido no estúdio.</p> : null}
            <div className="mt-3 whitespace-pre-wrap rounded-xl bg-[#100d0b] p-3 text-sm leading-relaxed text-[#f3ead8]">{selectedQuote.artist_response?.trim() ? selectedQuote.artist_response : 'O tatuador ainda não escreveu uma resposta para este pedido.'}</div>
            {selectedQuote.briefing ? <p className="mt-3 whitespace-pre-wrap text-sm text-[#b8a888]">Seu pedido: {selectedQuote.briefing}</p> : null}
          </div>
        )}
        {loading ? (
          <div className="h-16 animate-pulse rounded-xl bg-surface-container-lowest" />
        ) : quotes.length === 0 ? (
          <p className="rounded-xl bg-surface-container-low p-4 text-body-sm text-on-surface-variant">
            Nenhum orçamento ainda. Gere uma ficha na tela Orçar para começar — as respostas do tatuador aparecem aqui.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {quotes.map((quote) => (
              <li key={quote.id}>
                <button type="button" onClick={() => setSelectedQuote(quote)} aria-label="Abrir resposta do orçamento" className="relative z-10 block w-full cursor-pointer rounded-2xl border border-[#3a322a] bg-[#171310] p-4 text-left transition hover:border-[#8a6d3b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c9a45c]">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-[#f3ead8]">{quote.style || 'Orçamento'}</span>
                    <span className="text-xs text-[#b8a888]">{statusLabel(quote.status)}</span>
                  </span>
                  <span className="mt-1 block text-sm text-[#d8cbb8]">{[quote.color, quote.place, quote.size ? quote.size + ' cm' : null].filter(Boolean).join(' · ')}</span>
                  <span className="mt-2 block font-semibold text-[#e8c87a]">{priceLabel(quote)}</span>
                  {quote.artist_response?.trim() ? <span className="mt-2 line-clamp-2 block text-sm text-[#d8cbb8]">{quote.artist_response}</span> : null}
                  <span className="mt-3 block text-sm font-medium text-[#c9a45c]">Clique para ver a resposta completa ›</span>
                </button>
              </li>
            ))}
            </ul>
        )}
      </section>
    </div>
  )
}

function normalizeStudioCode(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/\s+/g, '');
}


function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function priceLabel(quote: QuoteRequestRow): string {
  if (quote.needs_in_person) return 'Orçamento presencial';
  if (quote.artist_final_value != null) return 'Valor definido: ' + formatBRL(Number(quote.artist_final_value));
  if (quote.estimate_min != null && quote.estimate_max != null) {
    return 'Estimativa: ' + formatBRL(Number(quote.estimate_min)) + ' a ' + formatBRL(Number(quote.estimate_max));
  }
  return 'Aguardando valor do tatuador';
}

function statusLabel(status: string | null | undefined): string {
  if (!status) return 'Enviada';
  return status;
}
