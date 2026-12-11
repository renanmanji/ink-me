'use client'

import { useState } from 'react'
import { CircleDot, Ruler, Target, Waves } from 'lucide-react'
import { type BodyView, type Draft, bodyRegions, findRegion } from '@/lib/ink-data'
import { BodyMap } from './body-map'

type Props = {
  draft: Draft
  onDraftChange: (patch: Partial<Draft>) => void
}

const sizePresets = [
  { label: 'Pequena', hint: 'até 6cm', value: 6 },
  { label: 'Média', hint: '7 a 14cm', value: 12 },
  { label: 'Grande', hint: '15 a 25cm', value: 22 },
  { label: 'Fechamento Total', hint: 'acima de 25cm', value: 35 },
]

const presetFor = (size: number) => (size <= 6 ? 0 : size <= 14 ? 1 : size <= 25 ? 2 : 3)

export function AnatomyStep({ draft, onDraftChange }: Props) {
  const region = findRegion(draft.place)
  const [view, setView] = useState<BodyView>(region.view)
  const activePreset = presetFor(draft.size)

  const selectPlace = (place: string) => {
    onDraftChange({ place })
    setView(findRegion(place).view)
  }

  return (
    <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:items-start">
      <div className="flex flex-col gap-3 rounded-lg bg-surface-container-low p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-label-sm uppercase text-on-surface-variant">Figura // Projeção</span>
          <div className="flex rounded-md bg-surface-container-high p-0.5" role="group" aria-label="Vista do manequim">
            {(['frente', 'costas'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setView(option)}
                aria-pressed={view === option}
                className={`rounded px-3 py-1 font-mono text-label-sm uppercase transition-colors ${
                  view === option ? 'bg-surface-container-lowest font-bold text-primary shadow-sm' : 'text-on-surface-variant'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <BodyMap view={view} regions={bodyRegions} selected={region} onSelect={selectPlace} />

        <label className="flex flex-col gap-1">
          <span className="font-mono text-label-sm uppercase text-outline">Ou escolha na lista</span>
          <select
            value={draft.place}
            onChange={(event) => selectPlace(event.target.value)}
            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm text-on-surface focus:outline-2 focus:outline-primary"
          >
            {(['frente', 'costas'] as const).map((group) => (
              <optgroup key={group} label={group === 'frente' ? 'Frente' : 'Costas'}>
                {bodyRegions
                  .filter((item) => item.view === group)
                  .map((item) => (
                    <option key={item.label} value={item.label}>
                      {item.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-lg border border-primary/30 bg-surface-container-lowest p-4 shadow-sm" aria-live="polite">
          <div className="flex items-start justify-between gap-2">
            <span className="flex items-start gap-2">
              <Target className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span className="flex flex-col">
                <strong className="font-serif text-headline-sm font-semibold leading-tight text-on-surface">{region.label}</strong>
                <span className="font-mono text-label-sm uppercase text-outline">Vista {region.view}</span>
              </span>
            </span>
            <span className="shrink-0 rounded bg-primary-container px-2 py-0.5 font-mono text-label-sm font-bold uppercase text-on-primary">
              Alvo ativo
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-3 border-t border-outline-variant/40 pt-3">
            <div className="flex flex-col gap-1">
              <dt className="flex items-center gap-1 font-mono text-label-sm uppercase text-outline">
                <CircleDot className="size-3.5" aria-hidden="true" /> Sensibilidade
              </dt>
              <dd className="flex items-center gap-2">
                <span className="flex gap-0.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((level) => (
                    <span
                      key={level}
                      className={`h-2 w-3 rounded-sm ${level <= region.sensitivity ? 'bg-primary-container' : 'bg-surface-container-high'}`}
                    />
                  ))}
                </span>
                <span className="text-body-sm font-semibold text-on-surface">{region.sensitivity}/5</span>
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="flex items-center gap-1 font-mono text-label-sm uppercase text-outline">
                <Waves className="size-3.5" aria-hidden="true" /> Curvatura
              </dt>
              <dd className="text-body-sm font-semibold text-on-surface">{region.curvature}</dd>
            </div>
          </dl>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-mono text-label-sm font-bold uppercase text-primary">Proporções // Escala real</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
            {sizePresets.map((preset, index) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onDraftChange({ size: preset.value })}
                aria-pressed={activePreset === index}
                className={`flex flex-col items-center gap-0.5 rounded-lg border px-2 py-2 transition-colors ${
                  activePreset === index
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary'
                }`}
              >
                <span className="font-mono text-label-md font-bold">{preset.label}</span>
                <span className={`text-label-sm ${activePreset === index ? 'text-primary-fixed' : 'text-outline'}`}>{preset.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2 rounded-lg bg-surface-container-low p-4">
          <label htmlFor="size" className="flex items-center justify-between font-mono text-label-sm uppercase text-on-surface-variant">
            <span className="flex items-center gap-1.5">
              <Ruler className="size-4 text-tertiary" aria-hidden="true" /> Ajuste fino
            </span>
            <b className="text-label-lg text-primary">{draft.size} cm</b>
          </label>
          <input
            id="size"
            type="range"
            min={3}
            max={45}
            value={draft.size}
            onChange={(event) => onDraftChange({ size: Number(event.target.value) })}
            className="w-full accent-primary-container"
          />
          <div className="flex justify-between font-mono text-label-sm text-outline" aria-hidden="true">
            <span>3cm</span>
            <span>24cm</span>
            <span>45cm</span>
          </div>
        </div>
      </div>
    </div>
  )
}
