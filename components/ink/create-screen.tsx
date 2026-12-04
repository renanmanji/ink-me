import { ArrowLeft, ArrowRight, Mail, NotebookPen, Ruler } from 'lucide-react'
import { type Draft, brl, createSteps, estimate, places, styles } from '@/lib/ink-data'
import { ConceptStep } from './concept-step'
import { Chip } from './screen-intro'

const stepTag = ['O conceito criativo', 'Anatomia e medidas', 'Linguagem visual', 'Ficha técnica', 'Estimativa']

type Props = {
  draft: Draft
  step: number
  onStepChange: (step: number) => void
  onDraftChange: (patch: Partial<Draft>) => void
  onRequestQuote: () => void
}

const stepCopy = [
  {
    title: 'Vamos tirar sua ideia do papel?',
    text: 'Descreva sua visão com suas próprias palavras. O tatuador usará isso como ponto de partida para criar uma arte exclusiva e atemporal.',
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
  const progress = Math.round(((step + 1) / createSteps.length) * 100)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 font-mono text-label-sm uppercase">
          <span className="font-bold text-primary">
            Etapa {step + 1} de {createSteps.length} <span className="text-on-surface-variant">• {stepTag[step]}</span>
          </span>
          <span className="shrink-0 text-outline">{progress}% concluído</span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-surface-container-high"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-label="Progresso do projeto"
        >
          <div className="h-full rounded-full bg-primary-container transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        <ol className="-mx-1 flex gap-1 overflow-x-auto pb-1" aria-label="Etapas">
          {createSteps.map((label, index) => (
            <li key={label} className="shrink-0">
              <button
                type="button"
                onClick={() => (index === 0 || draft.idea.trim() ? onStepChange(index) : undefined)}
                aria-current={index === step ? 'step' : undefined}
                className={`rounded px-1 pb-1 font-mono text-label-sm transition-colors ${
                  index === step
                    ? 'border-b-2 border-primary font-bold text-primary'
                    : index < step
                      ? 'text-on-surface-variant hover:text-primary'
                      : 'text-outline hover:text-on-surface-variant'
                }`}
              >
                {index + 1}. {label}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-balance font-serif text-headline-md font-semibold leading-tight text-on-surface md:text-headline-lg">
            {stepCopy[step].title}
          </h1>
          <p className="max-w-xl text-pretty text-body-md leading-relaxed text-on-surface-variant">{stepCopy[step].text}</p>
        </div>
        <span className="mt-1 shrink-0 rotate-3 rounded border-2 border-primary/60 px-2 py-0.5 font-mono text-label-sm font-bold uppercase text-primary">
          Caderno nº 04
        </span>
      </header>

      <section className="flex flex-col gap-6 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6">
        {step === 0 && <ConceptStep draft={draft} onDraftChange={onDraftChange} />}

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
            {draft.meaning.trim() && (
              <div className="col-span-2 flex flex-col gap-0.5 rounded-lg bg-surface-container-low p-3 md:col-span-4">
                <dt className="font-mono text-label-sm uppercase text-outline">Significado</dt>
                <dd className="text-body-sm leading-relaxed text-on-surface">{draft.meaning}</dd>
              </div>
            )}
            {draft.elements.length > 0 && (
              <div className="col-span-2 flex flex-col gap-0.5 rounded-lg bg-surface-container-low p-3">
                <dt className="font-mono text-label-sm uppercase text-outline">Elementos obrigatórios</dt>
                <dd className="text-body-sm leading-relaxed text-on-surface">{draft.elements.join(', ')}</dd>
              </div>
            )}
            {draft.avoid.trim() && (
              <div className="col-span-2 flex flex-col gap-0.5 rounded-lg bg-surface-container-low p-3">
                <dt className="font-mono text-label-sm uppercase text-outline">Evitar</dt>
                <dd className="text-body-sm leading-relaxed text-on-surface">{draft.avoid}</dd>
              </div>
            )}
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

      {step === 0 && (
        <aside className="flex items-start gap-3 rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-4 md:p-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-fixed text-primary">
            <NotebookPen className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="font-serif text-headline-sm font-semibold text-on-surface">Nota do Studio de Criação</h2>
            <p className="text-pretty text-body-sm leading-relaxed text-on-surface-variant">
              Não se preocupe em ter tudo definido. Nossos artistas leem cada ficha com atenção e ajustam o conceito com você
              antes do primeiro traço.
            </p>
          </div>
        </aside>
      )}
    </div>
  )
}
