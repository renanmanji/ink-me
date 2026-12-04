import Image from 'next/image'
import { ArrowRight, BadgeCheck, BookMarked, CircleCheck, NotebookPen, PenLine, PenTool, WandSparkles } from 'lucide-react'
import { type Draft, type Flash, createSteps, flashes, howItWorks } from '@/lib/ink-data'
import { FlashCard } from './flash-card'

type Props = {
  draft: Draft
  draftTitle: string
  step: number
  onCreate: () => void
  onResume: () => void
  onExplore: () => void
  onUseFlash: (flash: Flash) => void
}

export function HomeScreen({ draft, draftTitle, step, onCreate, onResume, onExplore, onUseFlash }: Props) {
  const progress = ((step + 1) / createSteps.length) * 100
  const completed = createSteps.slice(0, step).join(' & ') || 'Ideia em andamento'

  return (
    <div className="flex flex-col gap-6 lg:gap-10">
      <section className="flex flex-col gap-4 pt-2 md:grid md:grid-cols-[1.15fr_1fr] md:items-center md:gap-10">
        <div className="flex flex-col gap-4">
          <span className="inline-flex items-center gap-1.5 self-start rounded bg-surface-container-high px-3 py-1 shadow-sm">
            <span className="size-1.5 animate-pulse rounded-full bg-primary-container" />
            <span className="font-mono text-label-sm font-bold uppercase tracking-wider text-primary">
              {'STUDIO & SKETCHBOOK PWA • V 2.4'}
            </span>
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-balance font-serif text-headline-lg-mobile font-semibold leading-tight tracking-tight text-on-surface md:text-headline-lg lg:text-display-lg">
              Sua próxima tattoo começa com uma ideia.
            </h1>
            <p className="text-pretty text-body-md leading-relaxed text-on-surface-variant md:max-w-lg">
              Transforme conceitos soltos em um projeto visual completo com proporções anatômicas, referências e estimativa
              real de orçamento.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={onCreate}
              className="flex items-center justify-center gap-2 rounded-lg bg-primary-container px-6 py-3.5 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
            >
              <PenTool className="size-5" aria-hidden="true" />
              Criar minha tattoo
            </button>
            <button
              type="button"
              onClick={onExplore}
              className="flex items-center justify-center gap-2 rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-5 py-3 font-mono text-label-lg font-bold uppercase tracking-wider text-on-surface shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-surface-container-low hover:shadow-md active:scale-95"
            >
              <BookMarked className="size-5 text-tertiary" aria-hidden="true" />
              Explorar inspirações
            </button>
          </div>
        </div>

        <div className="relative hidden aspect-[4/3] rotate-1 rounded-xl bg-surface-container-lowest p-3 shadow-xl md:block">
          <span
            aria-hidden="true"
            className="absolute -top-3 left-1/2 z-10 h-5 w-20 -translate-x-1/2 -rotate-2 rounded-sm bg-secondary-fixed/80 shadow-sm"
          />
          <span className="relative block size-full overflow-hidden rounded-lg bg-surface-container">
            <Image
              src="/flash-serpente.png"
              alt="Estudo botânico de serpente e peônias em traço fino"
              fill
              priority
              sizes="45vw"
              className="object-cover"
            />
          </span>
          <span className="absolute bottom-5 left-5 rounded bg-surface-container-highest/90 px-2 py-0.5 font-mono text-label-sm uppercase text-on-surface backdrop-blur-sm">
            {'FIG. 01 — Estudo botânico'}
          </span>
        </div>
      </section>

      <section id="flash" className="flex scroll-mt-24 flex-col gap-2">
        <div className="flex items-end justify-between">
          <div className="flex flex-col">
            <span className="font-mono text-label-sm uppercase text-outline">FOLHAS DO WORKBENCH</span>
            <h2 className="font-serif text-headline-sm font-semibold text-on-surface md:text-headline-md">Flash Recentes</h2>
          </div>
          <span className="font-mono text-label-md font-bold text-primary">32 NOVAS ARTES</span>
        </div>
        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 pt-3 md:-mx-8 md:px-8 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0">
          {flashes.map((flash) => (
            <FlashCard key={flash.id} flash={flash} onSelect={onUseFlash} />
          ))}
        </div>
      </section>

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:gap-8">
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <NotebookPen className="size-5 text-primary" aria-hidden="true" />
              <h2 className="font-serif text-headline-sm font-semibold text-on-surface">Rascunhos Recentes</h2>
            </div>
            <span className="font-mono text-label-sm font-bold uppercase text-outline">1 ATIVO</span>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="group flex flex-1 flex-col gap-2 rounded-xl border border-transparent bg-surface-container-lowest p-4 text-left shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:border-outline-variant/40 hover:shadow-xl active:scale-[0.99]"
          >
            <span className="flex items-start justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-surface-container transition-colors group-hover:bg-primary-fixed/30">
                  <PenLine className="size-7 text-primary transition-transform group-hover:rotate-6" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-mono text-label-sm font-bold uppercase text-primary">PROJETO #04</span>
                  <span className="truncate font-serif text-headline-sm font-semibold text-on-surface transition-colors group-hover:text-primary">
                    {draftTitle}
                  </span>
                  <span className="text-body-sm text-on-surface-variant">
                    {draft.style} · {draft.size}cm · Modificado hoje
                  </span>
                </span>
              </span>
              <span className="shrink-0 rounded bg-secondary-fixed px-2 py-1 font-mono text-label-sm font-bold text-on-secondary-fixed">
                Etapa {step + 1}/{createSteps.length}
              </span>
            </span>
            <span className="flex flex-col gap-1 pt-1">
              <span className="flex items-center justify-between gap-2 font-mono text-label-sm">
                <span className="truncate text-on-surface-variant">{step > 0 ? `${completed} concluídos` : completed}</span>
                <span className="shrink-0 font-bold text-primary">
                  {step >= 3 ? 'Pronto para estimativa' : 'Em construção'}
                </span>
              </span>
              <span className="block h-2 w-full overflow-hidden rounded-full bg-surface-container">
                <span
                  className="block h-full rounded-full bg-primary-container transition-all group-hover:brightness-110"
                  style={{ width: `${progress}%` }}
                />
              </span>
            </span>
            <span className="mt-auto flex items-center justify-between pt-2">
              <span className="flex items-center gap-1.5 font-mono text-label-sm text-on-surface-variant">
                <CircleCheck className="size-4 text-tertiary" aria-hidden="true" />
                Escala 1:1 pronta
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 font-mono text-label-sm font-bold uppercase text-on-primary shadow-sm transition-all group-hover:bg-primary-container">
                Retomar
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </span>
          </button>
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex flex-col">
            <span className="font-mono text-label-sm uppercase text-outline">MÉTODO WORKBENCH</span>
            <h2 className="font-serif text-headline-sm font-semibold text-on-surface">Como Funciona o INK ME</h2>
          </div>
          <ol className="flex flex-col gap-2">
            {howItWorks.map((item, index) => (
              <li key={item.title}>
                <button
                  type="button"
                  onClick={onCreate}
                  className="group flex w-full items-start gap-2 rounded-xl border border-transparent bg-surface-container-low p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-outline-variant/30 hover:bg-surface-container hover:shadow-md active:scale-[0.99]"
                >
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-label-md font-bold shadow-sm transition-all group-hover:scale-110 ${
                      index === 0
                        ? 'bg-primary-container text-on-primary'
                        : 'bg-surface-container-highest text-on-surface group-hover:bg-primary-container group-hover:text-on-primary'
                    }`}
                  >
                    0{index + 1}
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="font-serif text-headline-sm font-semibold text-on-surface transition-colors group-hover:text-primary">
                      {item.title}
                    </span>
                    <span className="text-body-sm text-on-surface-variant">{item.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="relative mt-2 flex flex-col gap-2 overflow-hidden rounded-xl bg-inverse-surface p-6 text-inverse-on-surface shadow-xl md:flex-row md:items-center md:justify-between md:p-8">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 -right-8 flex size-32 items-center justify-center rounded-full bg-primary-container/20"
        >
          <BadgeCheck className="size-20 rotate-12 text-primary/50" />
        </span>
        <div className="z-10 flex flex-col gap-1">
          <span className="font-mono text-label-sm font-bold uppercase tracking-wider text-primary-fixed">COMEÇAR AGORA</span>
          <h3 className="font-serif text-headline-sm font-semibold text-surface-container-lowest md:text-headline-md">
            Tem uma ideia na cabeça?
          </h3>
          <p className="text-body-sm text-surface-dim">
            Não precisa saber desenhar. O rascunho nasce aqui e se transforma em tinta na pele.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreate}
          className="z-10 inline-flex items-center justify-center gap-2 self-start rounded-lg bg-primary-container px-5 py-3 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-transform active:scale-95 md:mr-12 md:self-center"
        >
          <WandSparkles className="size-5" aria-hidden="true" />
          Abrir Novo Rascunho
        </button>
      </section>
    </div>
  )
}
