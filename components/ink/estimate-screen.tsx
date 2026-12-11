'use client'

import { useCallback, useEffect, useState } from 'react'
import { ClipboardList, Mail } from 'lucide-react'
import { type Draft, brl } from '@/lib/ink-data'
import { computeEstimates, type ArtistEstimate, type ManualReviewArtist } from '@/lib/pricing'
import { getSupabase, type QuoteRuleRow } from '@/lib/supabase'
import { useAuth } from './auth-context'
import { ScreenIntro } from './screen-intro'

type Props = {
  draft: Draft
  briefing: string
  referenceCount: number
  onBack: () => void
  onRequestQuote: (estimates: ArtistEstimate[], manual: ManualReviewArtist[]) => void
}

export function EstimateScreen({ draft, briefing, referenceCount, onBack, onRequestQuote }: Props) {
  const { user } = useAuth()
  const [estimates, setEstimates] = useState<ArtistEstimate[]>([])
  const [manualReview, setManualReview] = useState<ManualReviewArtist[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const client = getSupabase()
    if (!client || !user) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data: links } = await client.from('admin_clients').select('admin_id').eq('client_id', user.id)
    const adminIds = (links ?? []).map((link: { admin_id: string }) => link.admin_id)
    if (adminIds.length === 0) {
      setEstimates([])
      setManualReview([])
      setLoading(false)
      return
    }
    const { data: rules, error: rulesError } = await client
      .from('quote_rules')
      .select('*')
      .in('artist_id', adminIds)
      .eq('active', true)
    if (rulesError) {
      setError('Não foi possível carregar as regras de orçamento dos artistas.')
      setLoading(false)
      return
    }
    const { data: artists } = await client
      .from('profiles')
      .select('id, display_name')
      .in('id', adminIds)
    const names: Record<string, string> = {}
    for (const artist of (artists as { id: string; display_name: string }[]) ?? []) names[artist.id] = artist.display_name
    const result = computeEstimates(draft, (rules as QuoteRuleRow[]) ?? [], names, adminIds)
    setEstimates(result.estimates)
    setManualReview(result.manualReview)
    setLoading(false)
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ScreenIntro
        eyebrow="ESTIMATIVA DE VALORES & PROPORÇÕES"
        title="Quanto fica, por artista."
        description="Estimativa automática sempre disponível: vale a regra do tatuador quando houver; sem regra para estilo, região ou tamanho, usamos a faixa padrão de R$ 200 a R$ 1.000 para qualquer região. Estimativa — não preço final."
      />
      {error && (
        <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-surface-container-lowest" />
      ) : (
        <>
          {estimates.length === 0 && manualReview.length === 0 && (
            <p className="rounded-xl bg-surface-container-low p-6 text-body-sm text-on-surface-variant">
              Nenhuma regra compatível encontrada nos estúdios que você acompanha. Você ainda pode solicitar avaliação
              manual na próxima etapa.
            </p>
          )}
          {estimates.length > 0 && (
            <ul className="flex flex-col gap-3">
              {estimates.map((estimate) => (
                <li key={estimate.ruleId} className="flex flex-col gap-2 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-headline-sm font-semibold text-on-surface">{estimate.artistName}</span>
                    <span className="font-mono text-label-lg font-bold text-primary">
                      {brl(estimate.min)} — {brl(estimate.max)}
                    </span>
                  </div>
                  <p className="text-label-sm font-semibold text-primary">{estimate.source === 'default' ? 'Automática · faixa padrão R$ 200–R$ 1.000' : 'Automática · regra do tatuador'}</p><div className="flex flex-wrap gap-1.5">
                    {estimate.criteria.map((criterion) => (
                      <span key={criterion} className="rounded border border-outline-variant/40 px-2 py-0.5 font-mono text-label-sm text-on-surface-variant">
                        {criterion}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {manualReview.length > 0 && (
            <ul className="flex flex-col gap-2">
              {manualReview.map((artist) => (
                <li key={artist.ruleId} className="flex items-start gap-3 rounded-xl bg-surface-container-low p-4">
                  <ClipboardList className="mt-0.5 size-5 shrink-0 text-tertiary" aria-hidden="true" />
                  <span className="text-body-sm text-on-surface-variant">
                    <strong className="text-on-surface">{artist.artistName}</strong> prefere avaliar esse pedido
                    manualmente. Sem faixa estimada para este artista.
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-body-sm text-on-surface-variant">
            Estes valores são <strong>estimativas</strong> geradas pelas regras cadastradas por cada artista — o preço
            final só é definido por eles após análise.
          </p>
        </>
      )}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg px-3 py-2 font-mono text-label-md uppercase text-on-surface-variant transition-colors hover:bg-surface-container"
        >
          Voltar ao briefing
        </button>
        <button
          type="button"
          onClick={() => onRequestQuote(estimates, manualReview)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-mono text-label-md font-bold uppercase text-on-primary shadow-sm transition-all hover:bg-primary-container active:scale-95"
        >
          <Mail className="size-4" aria-hidden="true" /> Solicitar orçamento
        </button>
      </div>
    </div>
  )
}
