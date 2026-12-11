'use client'

import { useEffect, useState } from 'react'
import { CircleCheck, Send } from 'lucide-react'
import { type Draft, brl } from '@/lib/ink-data'
import type { ArtistEstimate, ManualReviewArtist } from '@/lib/pricing'
import { getSupabase } from '@/lib/supabase'
import { ScreenIntro } from './screen-intro'

type Props = {
  draft: Draft
  projectId: string | null
  briefing: string
  referenceCount: number
  estimates: ArtistEstimate[]
  manualReview: ManualReviewArtist[]
  onBack: () => void
}

type Recipient = { id: string; label: string; artistId: string | null }

export function RequestQuoteScreen({ draft, projectId, briefing, referenceCount, estimates, manualReview, onBack }: Props) {
  const [recipients, setRecipients] = useState<Recipient[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [availability, setAvailability] = useState('')
  const [contactName, setContactName] = useState('')
  const [contactCity, setContactCity] = useState('')
  const [sharing, setSharing] = useState({ briefing: true, references: true, measures: true, estimate: true, contact: true })
  const [confirmed, setConfirmed] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const client = getSupabase()
    if (!client) return
    ;(async () => {
      const options: Recipient[] = [
        ...estimates.map((estimate) => ({ id: `est:${estimate.artistId}`, label: `${estimate.artistName} · Automática${estimate.source === 'default' ? ' (faixa padrão)' : ' (regra do tatuador)'}`, artistId: estimate.artistId })),
        ...manualReview.map((artist) => ({ id: `man:${artist.artistId}`, label: artist.artistName, artistId: artist.artistId })),
      ]
      const { data: links } = await client.from('admin_clients').select('admin_id')
      const adminIds = [...new Set((links ?? []).map((link: { admin_id: string }) => link.admin_id))]
      for (const adminId of adminIds) {
        if (options.some((option) => option.artistId === adminId)) continue
        const { data: profile } = await client.from('profiles').select('id, display_name').eq('id', adminId).maybeSingle()
        if (profile) options.push({ id: `adm:${adminId}`, label: (profile as { display_name: string }).display_name, artistId: adminId })
      }
      setRecipients(options)
      if (options.length > 0) setSelected(options[0].id)
    })()
  }, [estimates, manualReview])

  const selectedRecipient = recipients.find((recipient) => recipient.id === selected) ?? null
  const selectedEstimate = estimates.find((estimate) => estimate.artistId === selectedRecipient?.artistId) ?? null

  const submit = async () => {
    const client = getSupabase()
    if (!client || !selectedRecipient?.artistId) {
      setError('Escolha um destinatário antes de enviar.')
      return
    }
    setSending(true)
    setError(null)
    const { error: insertError } = await client.from('quote_requests').insert({
      project_id: projectId,
      user_id: undefined,
      name: contactName || 'Cliente INK ME',
      city: contactCity,
      notes: '',
      briefing,
      reference_count: sharing.references ? referenceCount : 0,
      availability,
      style: draft.style,
      color: draft.color,
      place: draft.place,
      size: draft.size,
      hours: 0,
      estimate_min: sharing.estimate && selectedEstimate ? selectedEstimate.min : null,
      estimate_max: sharing.estimate && selectedEstimate ? selectedEstimate.max : null,
      manual_review: !selectedEstimate,
      recipient_id: selectedRecipient.artistId,
      status: 'Enviada',
    })
    if (insertError) {
      setError('Falha no envio: ' + insertError.message + '. Seu rascunho continua salvo — tente novamente.')
      setSending(false)
      return
    }
    setSent(true)
    setSending(false)
  }

  if (sent) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-xl bg-secondary-fixed p-6 text-on-secondary-fixed">
        <span className="flex items-center gap-2 font-mono text-label-lg font-bold uppercase">
          <CircleCheck className="size-5" aria-hidden="true" /> Pedido enviado
        </span>
        <p className="text-body-md">
          {selectedRecipient?.label} recebeu seu briefing{referenceCount > 0 ? ` com ${referenceCount} referência(s)` : ''}.
          Acompanhe o status em Meus Projetos.
        </p>
      </div>
    )
  }

  const reviewItems = [
    { key: 'briefing' as const, label: `Briefing (${briefing.length} caracteres)` },
    { key: 'references' as const, label: `${referenceCount} referência(s) do mural` },
    { key: 'measures' as const, label: `${draft.style} · ${draft.place} · ${draft.size} cm` },
    { key: 'estimate' as const, label: selectedEstimate ? `Faixa ${brl(selectedEstimate.min)} — ${brl(selectedEstimate.max)}` : 'Sem faixa (avaliação manual)' },
    { key: 'contact' as const, label: `Contato: ${contactName || '—'}${contactCity ? ` · ${contactCity}` : ''}` },
  ]

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ScreenIntro
        eyebrow="SOLICITAR ORÇAMENTO"
        title="Revise e envie ao artista."
        description="Escolha quem recebe, diga sua disponibilidade e confirme exatamente o que será compartilhado."
      />
      {error && (
        <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      <section className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
        <fieldset className="flex flex-col gap-2">
          <legend className="font-mono text-label-sm font-bold uppercase text-primary">Destinatário</legend>
          <div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={Boolean(selected?.startsWith('est:'))} disabled={!recipients.some((r) => r.id.startsWith('est:'))} onClick={() => { const first = recipients.find((r) => r.id.startsWith('est:')); if (first) setSelected(first.id) }} className={`rounded-full border px-4 py-2 text-label-md font-semibold disabled:opacity-40 ${selected?.startsWith('est:') ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant bg-white text-on-surface'}`}>Automática</button><button type="button" aria-pressed={Boolean(selected && !selected.startsWith('est:'))} disabled={!recipients.some((r) => !r.id.startsWith('est:'))} onClick={() => { const first = recipients.find((r) => !r.id.startsWith('est:')); if (first) setSelected(first.id) }} className={`rounded-full border px-4 py-2 text-label-md font-semibold disabled:opacity-40 ${selected && !selected.startsWith('est:') ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant bg-white text-on-surface'}`}>Manual</button></div><p className="text-body-sm text-on-surface-variant">Você pode alternar entre Automática e Manual quantas vezes quiser antes de enviar — nada fica travado.</p>{recipients.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant">
              Vincule-se a um estúdio na aba Orçamentos para solicitar orçamentos.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {recipients.map((recipient) => (
                <button
                  key={recipient.id}
                  type="button"
                  onClick={() => setSelected(recipient.id)}
                  aria-pressed={selected === recipient.id}
                  className={`rounded-lg border-2 px-3 py-2.5 text-left font-mono text-label-md uppercase transition-all ${
                    selected === recipient.id ? 'border-primary bg-primary-fixed/40 font-bold text-primary' : 'border-outline-variant/50 hover:border-outline'
                  }`}
                >
                  {recipient.label}
                </button>
              ))}
            </div>
          )}
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rq-name" className="font-mono text-label-sm font-bold uppercase text-primary">
            Seu nome
          </label>
          <input
            id="rq-name"
            value={contactName}
            onChange={(event) => setContactName(event.target.value)}
            className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-body-md text-on-surface focus:outline-2 focus:outline-primary"
            placeholder="Como o artista deve te chamar"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rq-city" className="font-mono text-label-sm font-bold uppercase text-primary">
            Cidade / bairro
          </label>
          <input
            id="rq-city"
            value={contactCity}
            onChange={(event) => setContactCity(event.target.value)}
            className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-body-md text-on-surface focus:outline-2 focus:outline-primary"
            placeholder="São Paulo, Pinheiros"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rq-availability" className="font-mono text-label-sm font-bold uppercase text-primary">
            Disponibilidade
          </label>
          <textarea
            id="rq-availability"
            rows={2}
            value={availability}
            onChange={(event) => setAvailability(event.target.value)}
            className="w-full resize-none rounded-lg border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-body-md text-on-surface focus:outline-2 focus:outline-primary"
            placeholder="Fins de semana à tarde, preferência por sessão única..."
          />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="font-mono text-label-sm font-bold uppercase text-primary">O que será compartilhado</legend>
          {reviewItems.map((item) => (
            <label key={item.key} className="flex items-center gap-2 text-body-sm text-on-surface">
              <input
                type="checkbox"
                checked={sharing[item.key]}
                onChange={(event) => setSharing((current) => ({ ...current, [item.key]: event.target.checked }))}
                className="size-4 accent-primary-container"
              />
              {item.label}
            </label>
          ))}
        </fieldset>
        <label className="flex items-center gap-2 rounded-lg bg-surface-container-low p-3 text-body-sm text-on-surface">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="size-4 accent-primary-container" />
          Confirmo o envio do pedido com os dados marcados acima.
        </label>
      </section>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg px-3 py-2 font-mono text-label-md uppercase text-on-surface-variant transition-colors hover:bg-surface-container"
        >
          Voltar
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={!confirmed || sending || !selectedRecipient}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-mono text-label-md font-bold uppercase text-on-primary shadow-sm transition-all hover:bg-primary-container active:scale-95 disabled:opacity-40"
        >
          <Send className="size-4" aria-hidden="true" /> {sending ? 'Enviando…' : 'Enviar pedido'}
        </button>
      </div>
    </div>
  )
}
