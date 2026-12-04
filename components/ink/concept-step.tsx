'use client'

import { useState, type KeyboardEvent } from 'react'
import { Ban, BookOpen, Lightbulb, ListChecks, PenLine, Plus, X } from 'lucide-react'
import type { Draft } from '@/lib/ink-data'

type Props = {
  draft: Draft
  onDraftChange: (patch: Partial<Draft>) => void
}

const fieldClass =
  'w-full resize-none rounded-lg border border-outline-variant/50 bg-surface-container-low p-4 text-body-md leading-relaxed text-on-surface placeholder:text-outline focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-fixed'

function FieldLabel({ htmlFor, icon: Icon, children, aside }: {
  htmlFor: string
  icon: typeof PenLine
  children: React.ReactNode
  aside?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <label htmlFor={htmlFor} className="flex items-start gap-2 font-mono text-label-sm font-bold uppercase leading-snug text-on-surface">
        <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        {children}
      </label>
      {aside}
    </div>
  )
}

export function ConceptStep({ draft, onDraftChange }: Props) {
  const [newElement, setNewElement] = useState('')

  const addElement = () => {
    const value = newElement.trim()
    if (!value || draft.elements.some((item) => item.toLowerCase() === value.toLowerCase())) return
    onDraftChange({ elements: [...draft.elements, value] })
    setNewElement('')
  }

  const removeElement = (value: string) => onDraftChange({ elements: draft.elements.filter((item) => item !== value) })

  const onElementKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    addElement()
  }

  return (
    <div className="flex flex-col gap-6 md:grid md:grid-cols-2 md:gap-x-6">
      <div className="flex flex-col gap-2 md:col-span-2">
        <FieldLabel
          htmlFor="idea"
          icon={PenLine}
          aside={<span className="shrink-0 font-mono text-label-sm font-bold uppercase text-primary">Obrigatório</span>}
        >
          O que você gostaria de tatuar?
        </FieldLabel>
        <textarea
          id="idea"
          rows={4}
          required
          maxLength={280}
          value={draft.idea}
          onChange={(event) => onDraftChange({ idea: event.target.value })}
          placeholder="Ex.: uma serpente envolvendo uma rosa aberta..."
          className={fieldClass}
        />
        <div className="flex items-start justify-between gap-3">
          <p className="flex items-start gap-2 text-body-sm italic leading-relaxed text-on-surface-variant">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-tertiary" aria-hidden="true" />
            <span>
              <b className="not-italic text-on-surface">Dica do atelier:</b> quanto mais descritivo sobre o tema, movimento e
              sentimento, melhor o resultado!
            </span>
          </p>
          <span className="shrink-0 font-mono text-label-sm text-outline">{draft.idea.length}/280</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 md:col-span-2">
        <FieldLabel htmlFor="meaning" icon={BookOpen}>
          Significado ou história por trás da arte
        </FieldLabel>
        <textarea
          id="meaning"
          rows={3}
          maxLength={400}
          value={draft.meaning}
          onChange={(event) => onDraftChange({ meaning: event.target.value })}
          placeholder="Uma memória, uma fase, uma pessoa..."
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-3">
        <FieldLabel
          htmlFor="new-element"
          icon={ListChecks}
          aside={
            <span className="shrink-0 font-mono text-label-sm uppercase text-outline" aria-live="polite">
              {draft.elements.length} selecionado{draft.elements.length === 1 ? '' : 's'}
            </span>
          }
        >
          Elementos obrigatórios
        </FieldLabel>
        {draft.elements.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Elementos obrigatórios adicionados">
            {draft.elements.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-1 rounded-md bg-primary-fixed py-1 pl-3 pr-1 font-mono text-label-sm font-bold text-primary"
              >
                {item}
                <button
                  type="button"
                  onClick={() => removeElement(item)}
                  aria-label={`Remover ${item}`}
                  className="rounded p-1 transition-colors hover:bg-primary-container/20"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-2 rounded-lg border border-outline-variant/50 bg-surface-container-low p-1.5 pl-3 focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed">
          <input
            id="new-element"
            type="text"
            maxLength={40}
            value={newElement}
            onChange={(event) => setNewElement(event.target.value)}
            onKeyDown={onElementKeyDown}
            placeholder="Adicionar outro elemento (Enter)"
            className="min-w-0 flex-1 bg-transparent text-body-sm text-on-surface placeholder:text-outline focus:outline-none"
          />
          <button
            type="button"
            onClick={addElement}
            disabled={!newElement.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-surface-container-high px-3 py-1.5 font-mono text-label-sm font-bold uppercase text-on-surface transition-colors hover:bg-surface-container-highest disabled:opacity-50"
          >
            Add <Plus className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="avoid" icon={Ban}>
          Elementos que deseja evitar (restrições)
        </FieldLabel>
        <div className="flex items-center gap-2 rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-3 focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-fixed">
          <Ban className="size-4 shrink-0 text-outline" aria-hidden="true" />
          <input
            id="avoid"
            type="text"
            maxLength={160}
            value={draft.avoid}
            onChange={(event) => onDraftChange({ avoid: event.target.value })}
            placeholder="Ex.: sem caveiras, sem cores chapadas"
            aria-describedby="avoid-hint"
            className="min-w-0 flex-1 bg-transparent text-body-md text-on-surface placeholder:text-outline focus:outline-none"
          />
        </div>
        <p id="avoid-hint" className="text-body-sm text-outline">
          Defina tudo o que não combina com seu estilo para afinar o rascunho.
        </p>
      </div>
    </div>
  )
}
