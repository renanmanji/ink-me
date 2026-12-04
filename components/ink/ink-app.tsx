'use client'

import { useState } from 'react'
import { type Draft, type Flash, type Screen } from '@/lib/ink-data'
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

  const navigate = (next: Screen) => {
    setScreen(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const updateDraft = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }))
  const draftTitle = `${draft.style} no ${draft.place.toLowerCase()}`

  const startNew = () => {
    setDraft({ ...initialDraft, idea: '', meaning: '', elements: [], avoid: '' })
    setStep(0)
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
            <ProjectsScreen draftTitle={draftTitle} step={step} onOpen={() => navigate('criar')} onNew={startNew} />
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
          {screen === 'orcar' && <QuoteScreen draft={draft} />}
        </div>
      </main>
      <BottomNav screen={screen} onNavigate={handleNav} />
    </div>
  )
}
