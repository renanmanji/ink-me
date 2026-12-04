import type { ReactNode } from 'react'

type Props = {
  eyebrow: string
  title: string
  description: string
  children?: ReactNode
}

export function ScreenIntro({ eyebrow, title, description, children }: Props) {
  return (
    <div className="flex flex-col gap-1 pt-2">
      {children}
      <span className="font-mono text-label-sm uppercase text-outline">{eyebrow}</span>
      <h1 className="text-balance font-serif text-headline-lg-mobile font-semibold tracking-tight text-on-surface md:text-headline-lg">
        {title}
      </h1>
      <p className="text-pretty text-body-md leading-relaxed text-on-surface-variant">{description}</p>
    </div>
  )
}

type ChipProps = {
  label: string
  selected: boolean
  onSelect: () => void
}

export function Chip({ label, selected, onSelect }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-lg border px-4 py-2.5 font-mono text-label-md uppercase transition-all active:scale-95 ${
        selected
          ? 'border-primary-container bg-primary-container font-bold text-on-primary shadow-md'
          : 'border-outline-variant/40 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
      }`}
    >
      {label}
    </button>
  )
}
