import { ArrowLeft, ArrowRight, Mail, Ruler } from 'lucide-react'
import { type Draft, brl, createSteps, estimate, places, styles } from '@/lib/ink-data'
import { Chip, ScreenIntro } from './screen-intro'

type Props = {
  draft: Draft
  step: number
  onStepChange: (step: number) => void
  onDraftChange: (patch: Partial<Draft>) => void
  onRequestQuote: () => void
}

const stepCopy = [
  {
    title: 'O que essa tattoo significa para você?',
    text: 'Pode ser uma memória, uma pessoa, um lugar ou só uma sensação. Escreva do seu jeito.',
  },
  { title: 'Onde ela vai viver?', text: 'Escolha a região e o tamanho real. A régua acompanha o caimento no corpo.' },
  { title: 'Que linguagem visual combina com ela?', text: 'Um ponto de partida — você pode ajustar depois com o artista.' },
  { title: 'Confira sua ficha técnica', text: 'Revise tudo antes de gerar a estimativa de orçamento.' },
  { title: 'Sua estimativa está pronta', text: 'Uma referência para planejar. O valor final é definido pelo tatuador.' },
]

export function CreateScreen({ draft, step, onStepChange, onDraftChange, onRequestQuote }: Props) {
  const quote = estimate(draft)
  const isLast = step === createSteps.length - 1
  const canAdvance = step !== 0 || draft.idea.trim().length > 0

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ScreenIntro eyebrow="PROJETO NOVO · SEM PRESSA" title="Uma ideia, sua história." description="Comece pelo sentimento. A forma vem depois." />

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between font-mono text-label-sm uppercase">
          <span className="text-on-surface-variant">
            Etapa {step + 1}/{createSteps.length} — <b className="text-primary">{createSteps[step]}</b>
          </span>
          <span className="text-outline">{Math.round(((step + 1) / createSteps.length) * 100)}%</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {createSteps.map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => (index === 0 || draft.idea.trim() ? onStepChange(index) : undefined)}
              aria-label={`Ir para etapa ${index + 1}: ${label}`}
              aria-current={index === step ? 'step' : undefined}
              className={`h-2 rounded-full transition-colors ${index <= step ? 'bg-primary-container' : 'bg-surface-container-high'}`}
            />
          ))}
        </div>
      </div>

      <section className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-serif text-headline-sm font-semibold text-on-surface md:text-headline-md">{stepCopy[step].title}</h2>
          <p className="text-body-sm text-on-surface-variant">{stepCopy[step].text}</p>
        </div>

        {step === 0 && (
          <div className="flex flex-col gap-2">
            <label htmlFor="idea" className="font-mono text-label-sm font-bold uppercase text-primary">
              Minha ideia, em poucas palavras
            </label>
            <textarea
              id="idea"
              rows={5}
              value={draft.idea}
              maxLength={280}
              onChange={(event) => onDraftChange({ idea: event.target.value })}
              placeholder="Ex.: quero guardar comigo a lembrança das tardes no jardim da minha avó..."
              className="w-full resize-none rounded-lg border border-outline-variant/50 bg-surface-container-low p-4 text-body-md leading-relaxed text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-fixed"
            />
            <span className="self-end font-mono text-label-sm text-outline">{draft.idea.length}/280</span>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Local do corpo">
              {places.map((place) => (
                <Chip key={place} label={place} selected={draft.place === place} onSelect={() => onDraftChange({ place })} />
              ))}
            </div>
            <div className="flex flex-col gap-2 rounded-lg bg-surface-container-low p-4">
              <label htmlFor="size" className="flex items-center justify-between font-mono text-label-sm uppercase text-on-surface-variant">
                <span className="flex items-center gap-1.5">
                  <Ruler className="size-4 text-tertiary" aria-hidden="true" /> Tamanho real
                </span>
                <b className="text-label-lg text-primary">{draft.size} cm</b>
              </label>
              <input
                id="size"
                type="range"
                min={4}
                max={40}
                value={draft.size}
                onChange={(event) => onDraftChange({ size: Number(event.target.value) })}
                className="w-full accent-primary-container"
              />
              <div className="flex justify-between font-mono text-label-sm text-outline" aria-hidden="true">
                <span>4cm</span>
                <span>20cm</span>
                <span>40cm</span>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Estilo artístico">
            {styles.map((style) => (
              <Chip key={style} label={style} selected={draft.style === style} onSelect={() => onDraftChange({ style })} />
            ))}
          </div>
        )}

        {step === 3 && (
          <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {[
              ['Estilo', draft.style],
              ['Local', draft.place],
              ['Tamanho', `${draft.size} cm`],
              ['Sessão', `~${quote.hours}h`],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 rounded-lg bg-surface-container-low p-3">
                <dt className="font-mono text-label-sm uppercase text-outline">{label}</dt>
                <dd className="font-serif text-headline-sm font-semibold text-on-surface">{value}</dd>
              </div>
            ))}
            <div className="col-span-2 flex flex-col gap-0.5 rounded-lg bg-surface-container-low p-3 md:col-span-4">
              <dt className="font-mono text-label-sm uppercase text-outline">Ideia</dt>
              <dd className="text-body-sm leading-relaxed text-on-surface">{draft.idea}</dd>
            </div>
          </dl>
        )}

        {step === 4 && (
          <div className="flex flex-col gap-2 rounded-lg bg-inverse-surface p-5 text-inverse-on-surface">
            <span className="font-mono text-label-sm font-bold uppercase text-primary-fixed">
              {draft.style} · {draft.place} · {draft.size}cm
            </span>
            <strong className="font-serif text-headline-lg font-semibold text-surface-container-lowest">
              {brl(quote.min)} — {brl(quote.max)}
            </strong>
            <span className="text-body-sm text-surface-dim">Faixa estimada para uma sessão de ~{quote.hours}h</span>
            <button
              type="button"
              onClick={onRequestQuote}
              className="mt-2 inline-flex items-center justify-center gap-2 self-start rounded-lg bg-primary-container px-5 py-3 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-transform active:scale-95"
            >
              <Mail className="size-5" aria-hidden="true" />
              Pedir orçamento
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-outline-variant/30 pt-4">
          <button
            type="button"
            onClick={() => onStepChange(Math.max(0, step - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-mono text-label-md uppercase text-on-surface-variant transition-colors hover:bg-surface-container disabled:opacity-40"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Voltar
          </button>
          {!isLast && (
            <button
              type="button"
              onClick={() => onStepChange(step + 1)}
              disabled={!canAdvance}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 font-mono text-label-md font-bold uppercase text-on-primary shadow-sm transition-all hover:bg-primary-container active:scale-95 disabled:opacity-40"
            >
              Continuar <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
