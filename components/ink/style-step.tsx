import Image from 'next/image'
import { Check, Palette } from 'lucide-react'
import { type Draft, type InkColor, type TattooStyle, inkColors, styleCatalog } from '@/lib/ink-data'

type Props = {
  draft: Draft
  onDraftChange: (patch: Partial<Draft>) => void
}

const recommendedColor: Record<TattooStyle, InkColor> = {
  'Fine line': 'Preto e cinza',
  'Old School': 'Colorido',
  Neotradicional: 'Colorido',
  Blackwork: 'Black',
  Tribal: 'Black',
  Dotwork: 'Black',
  Realismo: 'Preto e cinza',
  Aquarela: 'Colorido',
  'New School': 'Colorido',
  Anime: 'Colorido',
}

const swatches: Record<InkColor, string[]> = {
  Colorido: ['bg-primary-container', 'bg-tertiary', 'bg-secondary-fixed'],
  'Preto e cinza': ['bg-on-surface', 'bg-outline', 'bg-outline-variant'],
  Black: ['bg-on-surface'],
}

export function StyleStep({ draft, onDraftChange }: Props) {
  const suggestion = recommendedColor[draft.style]

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 flex w-full items-center justify-between font-mono text-label-sm font-bold uppercase text-on-surface">
          <span>Estilo // Agulha & tinta</span>
          <span className="text-primary">1 selecionado</span>
        </legend>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {styleCatalog.map((style) => {
            const isActive = draft.style === style.name
            return (
              <button
                key={style.name}
                type="button"
                onClick={() => onDraftChange({ style: style.name })}
                aria-pressed={isActive}
                className={`group relative flex flex-col gap-2 rounded-lg border-2 bg-surface-container-lowest p-2 text-left transition-all ${
                  isActive ? 'border-primary shadow-md' : 'border-transparent shadow-sm hover:border-outline-variant'
                }`}
              >
                <span className="relative aspect-[4/3] overflow-hidden rounded-md bg-surface-container">
                  <Image
                    src={style.image}
                    alt={style.alt}
                    fill
                    sizes="(min-width: 768px) 220px, 45vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {isActive && (
                    <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-primary text-on-primary shadow">
                      <Check className="size-4" aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="flex items-start justify-between gap-1 px-1">
                  <strong className="font-serif text-headline-sm font-semibold leading-tight text-on-surface">{style.name}</strong>
                  <span
                    className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-label-sm ${
                      isActive ? 'bg-primary-fixed text-primary' : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {style.needle}
                  </span>
                </span>
                <span className="px-1 pb-1 text-body-sm leading-snug text-on-surface-variant">{style.description}</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3 border-t border-outline-variant/30 pt-5">
        <legend className="mb-3 flex items-center gap-2 font-mono text-label-sm font-bold uppercase text-on-surface">
          <Palette className="size-4 text-primary" aria-hidden="true" /> Paleta // Cor da tinta
        </legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {inkColors.map((ink) => {
            const isActive = draft.color === ink.name
            return (
              <button
                key={ink.name}
                type="button"
                onClick={() => onDraftChange({ color: ink.name })}
                aria-pressed={isActive}
                className={`flex items-center gap-3 rounded-lg border-2 p-3 text-left transition-colors sm:flex-col sm:items-start ${
                  isActive ? 'border-primary bg-primary-fixed/40' : 'border-outline-variant/60 bg-surface-container-lowest hover:border-outline'
                }`}
              >
                <span className="flex shrink-0 -space-x-1.5" aria-hidden="true">
                  {swatches[ink.name].map((swatch) => (
                    <span key={swatch} className={`size-6 rounded-full border-2 border-surface-container-lowest ${swatch}`} />
                  ))}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <strong className="font-mono text-label-lg font-bold text-on-surface">{ink.name}</strong>
                    {suggestion === ink.name && (
                      <span className="rounded bg-tertiary/15 px-1.5 font-mono text-label-sm uppercase text-tertiary">Sugerido</span>
                    )}
                  </span>
                  <span className="text-body-sm leading-snug text-on-surface-variant">{ink.description}</span>
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>
    </div>
  )
}
