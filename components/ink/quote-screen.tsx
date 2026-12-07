'use client'

import { useState, type FormEvent } from 'react'
import { CircleCheck, Send } from 'lucide-react'
import { type Draft, brl, estimate } from '@/lib/ink-data'
import { getSupabase } from '@/lib/supabase'
import { useAuth } from './auth-context'
import { ScreenIntro } from './screen-intro'

type Props = {
  draft: Draft
  projectId: string | null
}

const inputClass =
  'w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-body-md text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-fixed'

export function QuoteScreen({ draft, projectId }: Props) {
  const { user } = useAuth()
  const [name, setName] = useState(user?.email ? name : '')
  const [city, setCity] = useState('')
  const [notes, setNotes] = useState('')
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const quote = estimate(draft)

  const sheet = [
    'FICHA TÉCNICA — INK ME',
    `Nome: ${name}`,
    `Cidade: ${city}`,
    `Ideia: ${draft.idea || 'A definir'}`,
    `Estilo: ${draft.style} · ${draft.color}`,
    `Local: ${draft.place} · ${draft.size}cm`,
    `Sessão estimada: ~${quote.hours}h`,
    `Faixa de referência: ${brl(quote.min)} — ${brl(quote.max)}`,
    notes ? `Observações: ${notes}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setSaveError(null)
    const client = getSupabase()
    if (client) {
      const { error: insertError } = await client.from('quote_requests').insert({
      project_id: projectId,
      user_id: user?.id ?? null,
      name,
      city,
      notes,
      style: draft.style,
      color: draft.color,
      place: draft.place,
      size: draft.size,
      estimate_min: quote.min,
      estimate_max: quote.max,
      hours: quote.hours,
      })
      if (insertError) {
        setSaveError('Não foi possível registrar sua ficha, mas você ainda pode enviá-la pelo WhatsApp.')
      }
    }
    setShareUrl(`https://wa.me/?text=${encodeURIComponent(sheet)}`)
    setSubmitting(false)
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <ScreenIntro
        eyebrow="ORÇAMENTO COM ARTISTAS LOCAIS"
        title="Envie sua ficha técnica."
        description="Montamos tudo o que o tatuador precisa saber para responder com um valor justo."
      />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1.3fr_1fr] lg:items-start lg:gap-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
          <div className="flex flex-col gap-4 md:grid md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="quote-name" className="font-mono text-label-sm font-bold uppercase text-primary">
                Seu nome
              </label>
              <input id="quote-name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Marina Costa" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="quote-city" className="font-mono text-label-sm font-bold uppercase text-primary">
                Cidade / bairro
              </label>
              <input id="quote-city" required autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} placeholder="São Paulo, Pinheiros" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="quote-notes" className="font-mono text-label-sm font-bold uppercase text-primary">
              Observações (opcional)
            </label>
            <textarea
              id="quote-notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={`${inputClass} resize-none leading-relaxed`}
              placeholder="Disponibilidade, alergias, referências extras..."
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-primary-container px-6 py-3.5 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95 disabled:opacity-50"
          >
            <Send className="size-5" aria-hidden="true" /> {submitting ? 'Preparando…' : 'Gerar ficha'}
          </button>
          {saveError && (
            <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-surface">
              {saveError}
            </div>
          )}
          {shareUrl && (
            <div role="status" className="flex flex-col gap-2 rounded-lg bg-secondary-fixed p-4 text-on-secondary-fixed">
              <span className="flex items-center gap-2 font-mono text-label-md font-bold uppercase">
                <CircleCheck className="size-4" aria-hidden="true" /> Ficha pronta para enviar
              </span>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 self-start rounded-lg bg-primary px-4 py-2 font-mono text-label-sm font-bold uppercase text-on-primary"
              >
                Enviar pelo WhatsApp
              </a>
            </div>
          )}
        </form>

        <aside className="flex flex-col gap-2 rounded-xl bg-surface-container-low p-5 shadow-sm lg:sticky lg:top-24" aria-label="Prévia da ficha técnica">
          <span className="font-mono text-label-sm uppercase text-outline">PRÉVIA DA FICHA</span>
          <pre className="whitespace-pre-wrap break-words font-mono text-label-md leading-relaxed text-on-surface">{sheet}</pre>
        </aside>
      </div>
    </div>
  )
}
