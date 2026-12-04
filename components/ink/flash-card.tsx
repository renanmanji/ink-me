import Image from 'next/image'
import type { Flash } from '@/lib/ink-data'

type Props = {
  flash: Flash
  onSelect: (flash: Flash) => void
}

export function FlashCard({ flash, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={() => onSelect(flash)}
      aria-label={`Usar ${flash.title} como referência`}
      className="group relative flex w-[270px] shrink-0 snap-start flex-col gap-1 rounded-xl bg-surface-container-lowest p-2 text-left shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl active:scale-[0.98] lg:w-auto"
    >
      <span
        aria-hidden="true"
        className={`absolute -top-2.5 left-1/2 z-10 h-4 w-16 -translate-x-1/2 rounded-sm shadow-sm transition-transform ${
          flash.tape === 'blush' ? 'bg-secondary-fixed/80' : 'bg-surface-container-highest/80'
        } ${flash.tapeRotation}`}
      />
      <span className="relative block h-48 w-full overflow-hidden rounded-lg bg-surface-container">
        <Image
          src={flash.image}
          alt={flash.alt}
          fill
          sizes="(max-width: 1024px) 270px, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span
          className={`absolute bottom-2 left-2 rounded px-2 py-0.5 font-mono text-label-sm uppercase backdrop-blur-sm ${
            flash.highlight ? 'bg-primary text-on-primary' : 'bg-surface-container-highest/90 text-on-surface'
          }`}
        >
          {flash.label}
        </span>
      </span>
      <span className="flex flex-col pt-1">
        <span className="font-serif text-headline-sm font-semibold leading-snug text-on-surface transition-colors group-hover:text-primary">
          {flash.title}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded bg-surface-container px-2 py-0.5 font-mono text-label-sm text-on-surface-variant">
            {flash.place} {flash.size}cm
          </span>
          <span className="rounded bg-secondary-fixed px-2 py-0.5 font-mono text-label-sm font-bold text-on-secondary-fixed">
            {flash.hours}
          </span>
          <span className="rounded bg-surface-container-high px-2 py-0.5 font-mono text-label-sm text-tertiary">{flash.ink}</span>
        </span>
      </span>
    </button>
  )
}
