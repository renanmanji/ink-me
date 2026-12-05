'use client'

import { useCallback, useEffect, useState } from 'react'
import { type Draft, type Flash, type Screen } from '@/lib/ink-data'
import { supabase, projectToRow, type ProjectRow } from '@/lib/supabase'
import { AppHeader } from './app-header'
import { BottomNav } from './bottom-nav'
import { CreateScreen } from './create-screen'
import { HomeScreen } from './home-screen'
import { ProjectsScreen } from './projects-screen'
import { QuoteScreen } from './quote-screen'
import { ValuesScreen } from './values-screen'

const initialDraft: Draft = {
  idea: 'Uma serpente envolvendo uma rosa aberta com espinhos sutis e gotas de orvalho, simbolizando renascimento e proteção.',
  meaning: 'Superação de um ciclo desafiador no último ano, buscando um visual que transmita força e delicadeza ao mesmo tempo.',
  elements: ['Serpente fluida', 'Rosa aberta', 'Escamas detalhadas'],
  avoid: 'Sem caveiras, sem cores chapadas muito vibrantes',
  style: 'Fine line',
  color: 'Preto e cinza',
  place: 'Antebraço Esquerdo',
  size: 14,
}

export function InkApp() {
  const [screen, setScreen] = useState<Screen>('inicio')
  const [draft, setDraft] = useState<Draft>(initialDraft)
  const [step, setStep] = useState(3)
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [savingProgress, setSavingProgress] = useState(false)

  const draftTitle = `${draft.style} no ${draft.place.toLowerCase()}`

  // Salva (ou atualiza) o rascunho atual no banco sempre que ele muda.
  const persistProgress = useCallback(
    async (currentDraft: Draft, currentStep: number) => {
      const row = projectToRow({
        title: `${currentDraft.style} no ${currentDraft.place.toLowerCase()}`,
        idea: currentDraft.idea,
        meaning: currentDraft.meaning,
        elements: currentDraft.elements,
        avoid: currentDraft.avoid,
        style: currentDraft.style,
        color: currentDraft.color,
        place: currentDraft.place,
        size: currentDraft.size,
        step: currentStep,
        image: '/flash-serpente.png',
      })
      setSavingProgress(true)
      if (activeProjectId) {
        await supabase.from('projects').update(row).eq('id', activeProjectId)
      } else {
        const { data } = await supabase.from('projects').insert(row).select('id').maybeSingle()
        if (data?.id) setActiveProjectId(data.id)
      }
      setSavingProgress(false)
    },
    [activeProjectId],
  )

  // Debounce: evita uma gravação no banco a cada tecla digitada.
  useEffect(() => {
    if (screen !== 'criar') return
    const timer = setTimeout(() => {
      persistProgress(draft, step)
    }, 800)
    return () => clearTimeout(timer)
  }, [draft, step, screen, persistProgress])

  const navigate = (next: Screen) => {
    setScreen(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const updateDraft = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }))

  const startNew = () => {
    setDraft({ ...initialDraft, idea: '', meaning: '', elements: [], avoid: '' })
    setStep(0)
    setActiveProjectId(null)
    navigate('criar')
  }

  const applyFlash = (flash: Flash) => {
    setDraft({
      idea: `Inspirada no flash "${flash.title}".`,
      meaning: '',
      elements: [],
      avoid: '',
      style: flash.style,
      color: flash.style === 'Old School' ? 'Colorido' : 'Black',
      place: flash.place,
      size: flash.size,
    })
    setStep(1)
    setActiveProjectId(null)
    navigate('criar')
  }

  const openProject = (project: ProjectRow) => {
    setDraft({
      idea: project.idea,
      meaning: project.meaning,
      elements: Array.isArray(project.elements) ? project.elements : [],
      avoid: project.avoid,
      style: project.style as Draft['style'],
      color: project.color as Draft['color'],
      place: project.place,
      size: Number(project.size),
    })
    setStep(project.step)
    setActiveProjectId(project.id)
    navigate('criar')
  }

  const handleNav = (next: Screen) => (next === 'criar' && screen !== 'criar' ? startNew() : navigate(next))

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <AppHeader screen={screen} onNavigate={handleNav} />
      <main className="relative flex w-full flex-1 flex-col pb-24 pt-16 md:pb-12">
        <div className="mx-auto flex w-full max-w-6xl flex-col px-4 pb-10 pt-4 md:px-8 md:pt-8">
          {screen === 'inicio' && (
            <HomeScreen
              draft={draft}
              draftTitle={draftTitle}
              step={step}
              onCreate={startNew}
              onResume={() => navigate('criar')}
              onExplore={() => document.getElementById('flash')?.scrollIntoView({ behavior: 'smooth' })}
              onUseFlash={applyFlash}
            />
          )}
          {screen === 'projetos' && (
            <ProjectsScreen
              draft={draft}
              draftTitle={draftTitle}
              step={step}
              onOpen={() => navigate('criar')}
              onNew={startNew}
              onOpenProject={openProject}
            />
          )}
          {screen === 'criar' && (
            <CreateScreen
              draft={draft}
              step={step}
              onStepChange={setStep}
              onDraftChange={updateDraft}
              onRequestQuote={() => navigate('orcar')}
            />
          )}
          {screen === 'valores' && (
            <ValuesScreen draft={draft} onDraftChange={updateDraft} onRequestQuote={() => navigate('orcar')} />
          )}
          {screen === 'orcar' && <QuoteScreen draft={draft} projectId={activeProjectId} />}
        </div>
      </main>
      <BottomNav screen={screen} onNavigate={handleNav} />
    </div>
  )
}
