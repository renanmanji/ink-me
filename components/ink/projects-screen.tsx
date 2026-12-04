import Image from 'next/image'
import { ChevronRight, Plus } from 'lucide-react'
import { createSteps } from '@/lib/ink-data'
import { ScreenIntro } from './screen-intro'

type Props = {
  draftTitle: string
  step: number
  onOpen: () => void
  onNew: () => void
}

export function ProjectsScreen({ draftTitle, step, onOpen, onNew }: Props) {
  const projects = [
    { title: draftTitle, meta: `Etapa ${step + 1}/${createSteps.length} · Editado hoje`, image: '/flash-serpente.png', progress: (step + 1) / createSteps.length },
    { title: 'Pequeno sol de domingo', meta: 'Etapa 2/5 · Há 2 dias', image: '/flash-geometria.png', progress: 0.4 },
    { title: 'Coração da vó', meta: 'Etapa 1/5 · Há 1 semana', image: '/flash-coracao.png', progress: 0.2 },
  ]

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ScreenIntro eyebrow="SEU CADERNO PARTICULAR" title="Projetos guardados." description="Ideias em processo, esperando a hora certa." />
      <ul className="flex flex-col gap-2">
        {projects.map((project, index) => (
          <li key={project.title}>
            <button
              type="button"
              onClick={index === 0 ? onOpen : onNew}
              className="group flex w-full items-center gap-3 rounded-xl bg-surface-container-lowest p-3 text-left shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99]"
            >
              <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-surface-container">
                <Image src={project.image} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-mono text-label-sm font-bold uppercase text-primary">PROJETO #0{4 - index}</span>
                <span className="truncate font-serif text-headline-sm font-semibold text-on-surface group-hover:text-primary">
                  {project.title}
                </span>
                <span className="flex items-center gap-2">
                  <span className="block h-1.5 w-20 overflow-hidden rounded-full bg-surface-container">
                    <span className="block h-full rounded-full bg-primary-container" style={{ width: `${project.progress * 100}%` }} />
                  </span>
                  <span className="truncate font-mono text-label-sm text-on-surface-variant">{project.meta}</span>
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-outline transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onNew}
        className="flex items-center justify-center gap-2 self-start rounded-lg bg-primary-container px-6 py-3.5 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
      >
        <Plus className="size-5" aria-hidden="true" /> Nova ideia
      </button>
    </div>
  )
}
