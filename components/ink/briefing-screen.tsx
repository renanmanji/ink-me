'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { type Draft, brl } from '@/lib/ink-data'
import { buildBriefingFallback } from '@/lib/briefing'
import { getSupabase, type BriefingRow } from '@/lib/supabase'
import { ScreenIntro } from './screen-intro'

type Props = {
  draft: Draft
  projectId: string | null
  references: { note: string; traits: string[] }[]
  onBack: () => void
  onContinue: (prompt: string) => void
}

export function BriefingScreen({ draft, projectId, references, onBack, onContinue }: Props) {
  const [prompt, setPrompt] = useState('')
  const [notes, setNotes] = useState('')
  const [briefingId, setBriefingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generated = buildBriefingFallback(draft, references)

  useEffect(() => {
    const client = getSupabase()
    if (!client || !projectId) {
      setPrompt(generated)
      setLoading(false)
      return
    }
    ;(async () => {
      setLoading(true)
      const { data } = await client.from('briefings').select('*').eq('project_id', projectId).maybeSingle()
      if (data) {
        const row = data as BriefingRow
        setBriefingId(row.id)
        setPrompt(row.prompt || generated)
        setNotes(row.notes)
      } else {
        setPrompt(generated)
      }
      setLoading(false)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  const save = useCallback(
    async (nextPrompt: string, nextNotes: string) => {
      const client = getSupabase()
      if (!client || !projectId) return
      setError(null)
      if (briefingId) {
        const { error: saveError } = await client.from('briefings').update({ prompt: nextPrompt, notes: nextNotes }).eq('id', briefingId)
        if (saveError) setError('Não foi possível salvar o briefing.')
      } else {
        const { data, error: insertError } = await client
          .from('briefings')
          .insert({ project_id: projectId, prompt: nextPrompt, notes: nextNotes })
          .select('id')
          .maybeSingle()
        if (insertError) setError('Não foi possível salvar o briefing.')
        else if (data) setBriefingId((data as { id: string }).id)
      }
    },
    [briefingId, projectId],
  )

  const regenerate = () => {
    setPrompt(generated)
    save(generated, notes)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Não foi possível copiar. Selecione o texto manualmente.')
    }
  }

  const inputClass =
    'w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-4 py-3 text-body-md leading-relaxed text-on-surface placeholder:text-outline focus:outline-2 focus:outline-primary'

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ScreenIntro
        eyebrow="PROMPT & BRIEFING"
        title="O resumo que o artista vai ler."
        description="Montado a partir da ideia, do estilo, das medidas e das suas referências. Edite à vontade — o texto salvo é o que será enviado."
      />
      {error && (
        <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-surface-container-lowest" />
      ) : (
        <>
          <section className="flex flex-col gap-3 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-mono text-label-md font-bold uppercase text-primary">Prompt</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={regenerate}
                  className="rounded-lg border border-outline-variant/40 px-3 py-1.5 font-mono text-label-sm uppercase text-on-surface-variant transition-colors hover:bg-surface-container"
                >
                  Regenerar
                </button>
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/40 px-3 py-1.5 font-mono text-label-sm uppercase text-on-surface-variant transition-colors hover:bg-surface-container"
                >
                  {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>
            <textarea
              rows={10}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onBlur={() => save(prompt, notes)}
              className={`${inputClass} resize-y font-mono text-label-md`}
              placeholder="Descreva a tatuagem como se explicasse ao artista..."
            />
            <label htmlFor="briefing-notes" className="mt-2 font-mono text-label-sm font-bold uppercase text-primary">
              Observações extras (opcional)
            </label>
            <textarea
              id="briefing-notes"
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              onBlur={() => save(prompt, notes)}
              className={`${inputClass} resize-none`}
              placeholder="Alergias, sessões preferidas, dúvidas..."
            />
          </section>

          <aside className="flex items-start gap-3 rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-4">
            <span className="font-mono text-label-sm uppercase text-outline">PRÉVIA COMPLETA</span>
            <pre className="whitespace-pre-wrap break-words font-mono text-label-sm leading-relaxed text-on-surface-variant">
              {buildBriefingFallback(draft, references, prompt, notes)}
            </pre>
          </aside>
        </>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg px-3 py-2 font-mono text-label-md uppercase text-on-surface-variant transition-colors hover:bg-surface-container"
        >
          Voltar ao mural
        </button>
        <button
          type="button"
          onClick={() => {
            save(prompt, notes).then(() => onContinue(prompt))
          }}
          className="rounded-lg bg-primary px-5 py-2.5 font-mono text-label-md font-bold uppercase text-on-primary shadow-sm transition-all hover:bg-primary-container active:scale-95"
        >
          Continuar para Valores & Proporções
        </button>
      </div>
    </div>
  )
}
