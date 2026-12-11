import { CircleHelp, Mail } from 'lucide-react'
import { type Draft, brl, estimate, inkColors, places, styles } from '@/lib/ink-data'
import { Chip, ScreenIntro } from './screen-intro'

type Props = {
  draft: Draft
  onDraftChange: (patch: Partial<Draft>) => void
  onRequestQuote: () => void; isAdmin?: boolean
}

export function ValuesScreen({ draft, onDraftChange, onRequestQuote, isAdmin = false }: Props) {
  const quote = estimate(draft)

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <ScreenIntro
        eyebrow="TRANSPARÊNCIA PARA SE PLANEJAR"
        title="Uma primeira estimativa."
        description="Ajuste estilo, local e tamanho para ver a faixa de valores atualizar na hora."
      />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1.3fr_1fr] lg:items-start lg:gap-6">
        <section className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-md md:p-6" aria-label="Calculadora">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-mono text-label-sm font-bold uppercase text-primary">Estilo</legend>
            <div className="flex flex-wrap gap-2">
              {styles.map((style) => (
                <Chip key={style} label={style} selected={draft.style === style} onSelect={() => onDraftChange({ style })} />
              ))}
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-mono text-label-sm font-bold uppercase text-primary">Cor da tinta</legend>
            <div className="flex flex-wrap gap-2">
              {inkColors.map((ink) => (
                <Chip key={ink.name} label={ink.name} selected={draft.color === ink.name} onSelect={() => onDraftChange({ color: ink.name })} />
              ))}
            </div>
          </fieldset>
          <label className="flex flex-col gap-2">
            <span className="font-mono text-label-sm font-bold uppercase text-primary">Local do corpo</span>
            <select
              value={draft.place}
              onChange={(event) => onDraftChange({ place: event.target.value })}
              className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-sm text-on-surface focus:outline-2 focus:outline-primary"
            >
              {places.map((place) => (
                <option key={place} value={place}>
                  {place}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col gap-2">
            <label htmlFor="values-size" className="flex items-center justify-between font-mono text-label-sm font-bold uppercase text-primary">
              Tamanho <span className="text-label-lg">{draft.size} cm</span>
            </label>
            <input
              id="values-size"
              type="range"
              min={4}
              max={40}
              value={draft.size}
              onChange={(event) => onDraftChange({ size: Number(event.target.value) })}
              className="w-full accent-primary-container"
            />
          </div>
        </section>

        <aside className="relative flex flex-col gap-2 overflow-hidden rounded-xl bg-inverse-surface p-6 text-inverse-on-surface shadow-xl lg:sticky lg:top-24">
          <span className="font-mono text-label-sm font-bold uppercase tracking-wider text-primary-fixed">
            {draft.style} · {draft.color} · {draft.place}
          </span>
          <strong className="font-serif text-headline-lg font-semibold text-surface-container-lowest" aria-live="polite">
            {brl(quote.min)} — {brl(quote.max)}
          </strong>
          <span className="text-body-sm text-surface-dim">Faixa estimada para uma sessão de ~{quote.hours}h</span>
          <span className="my-2 h-px bg-inverse-on-surface/15" />
          <p className="text-body-sm leading-relaxed text-surface-dim">
            O orçamento real depende do desenho final, dos materiais e da experiência do profissional.
          </p>
          <button
            type="button"
            hidden={isAdmin} onClick={onRequestQuote}
            className="mt-2 inline-flex items-center justify-center gap-2 self-start rounded-lg bg-primary-container px-5 py-3 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-transform active:scale-95"
          >
            <Mail className="size-5" aria-hidden="true" /> Pedir orçamento
          </button>
        </aside>
      </div>
      <p className="flex items-start gap-2 rounded-lg bg-surface-container-low p-4 text-body-sm text-on-surface-variant">
        <CircleHelp className="mt-0.5 size-4 shrink-0 text-tertiary" aria-hidden="true" />
        Estimativa automática: regra do tatuador quando houver; sem regra, faixa padrão de R$ 200 a R$ 1.000 para qualquer região.
      </p>
    </div>
  )
}
