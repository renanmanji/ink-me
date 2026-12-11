'use client'

import { useCallback, useEffect, useState } from 'react'
import { type Draft, type Flash, type Screen, createSteps } from '@/lib/ink-data'
import { buildBriefingFallback } from '@/lib/briefing'
import type { ArtistEstimate, ManualReviewArtist } from '@/lib/pricing'
import { projectToRow, getSupabase, type ProjectRow } from '@/lib/supabase'
import { useAuth } from './auth-context'
import { AuthScreen } from './auth-screen'
import { ClientsScreen } from './clients-screen'
import { AppHeader } from './app-header'
import { BottomNav } from './bottom-nav'
import { CreateScreen } from './create-screen'
import { HomeScreen } from './home-screen'; import { AdminHomeScreen, OrdersScreen } from './orders-screen'; import { ProfileScreen } from './profile-screen'
import { ProjectsScreen } from './projects-screen'
import { QuoteScreen } from './quote-screen'
import { ValuesScreen } from './values-screen'
import { ReferencesScreen } from './references-screen'
import { BriefingScreen } from './briefing-screen'
import { EstimateScreen } from './estimate-screen'
import { RequestQuoteScreen } from './request-quote-screen'
import { RulesScreen } from './rules-screen'

type Flow = 'ficha' | 'referencias' | 'briefing' | 'estimativa' | 'pedido'

const initialDraft: Draft = {
  idea: 'Uma serpente envolvendo uma rosa aberta com espinhos sutis e gotas de orvalho, simbolizando renascimento e proteção.',
  meaning: 'Superação de um ciclo desafiador no último ano, buscando um visual que transmita força e delicadeza ao mesmo tempo.',
  elements: ['Serpente fluida', 'Rosa aberta', 'Escamas detalhadas'],
  avoid: 'Sem caveiras, sem cores chapadas muito vibrantes',
  style: 'Fine line',
  color: 'Preto e Cinza',
  place: 'Antebraço Esquerdo',
  size: 14,
}

export function InkApp() {
  const { user, loading, signOut, profile } = useAuth(); const isAdmin = profile?.role === 'admin'
  const [screen, setScreen] = useState<Screen>('inicio'); const [ordersFilter, setOrdersFilter] = useState('Todos')
  const [draft, setDraft] = useState<Draft>(initialDraft)
  const [step, setStep] = useState(3)
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [savingProgress, setSavingProgress] = useState(false)
  const [flow, setFlow] = useState<Flow>('ficha')
  const [referenceCount, setReferenceCount] = useState(0)
  const [references, setReferences] = useState<{ note: string; traits: string[] }[]>([])
  const [briefingText, setBriefingText] = useState('')
  const [estimates, setEstimates] = useState<ArtistEstimate[]>([])
  const [manualReview, setManualReview] = useState<ManualReviewArtist[]>([])

  const draftTitle = `${draft.style} no ${draft.place.toLowerCase()}`

  const persistProgress = useCallback(
    async (currentDraft: Draft, currentStep: number) => {
      const client = getSupabase()
      if (!client) return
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
      let savedId: string | null = null
      if (activeProjectId) {
        await client.from('projects').update(row).eq('id', activeProjectId)
        savedId = activeProjectId
      } else {
        const { data } = await client.from('projects').insert(row).select('id').maybeSingle()
        if (data?.id) {
          setActiveProjectId(data.id)
          savedId = data.id
        }
      }
      setSavingProgress(false)
      return savedId
    },
    [activeProjectId],
  )

  useEffect(() => {
    if (screen !== 'criar' || !user) return
    const timer = setTimeout(() => {
      persistProgress(draft, step)
    }, 800)
    return () => clearTimeout(timer)
  }, [draft, step, screen, user, persistProgress])

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface" aria-busy="true">
        <span className="size-8 animate-spin rounded-full border-4 border-surface-container-high border-t-primary-container" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className={`flex min-h-dvh flex-col bg-surface ${isAdmin ? 'admin-theme' : ''}`}> 
        <main className="flex w-full flex-1 flex-col px-4 pt-20 pb-10">
          <div className="mx-auto w-full max-w-6xl">
            <AuthScreen />
          </div>
        </main>
      </div>
    )
  }

  // Ao sair, limpa o estado local para não vazar dados entre contas.
  const handleSignOut = async () => {
    await signOut()
    setScreen('inicio')
    setDraft(initialDraft)
    setStep(3)
    setActiveProjectId(null)
  }

  const navigate = (next: Screen) => {
    setScreen(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const updateDraft = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }))

  const startNew = () => {
    setDraft({ ...initialDraft, idea: '', meaning: '', elements: [], avoid: '' })
    setStep(0)
    setActiveProjectId(null)
    setFlow('ficha')
    setBriefingText('')
    setEstimates([])
    setManualReview([])
    navigate('criar')
  }

  const applyFlash = (flash: Flash) => {
    setDraft({
      idea: `Inspirada no flash "${flash.title}".`,
      meaning: '',
      elements: [],
      avoid: '',
      style: flash.style,
      color: flash.style === 'Old School' ? 'Colorido' : 'Blackwork',
      place: flash.place,
      size: flash.size,
    })
    setStep(1)
    setActiveProjectId(null)
    setFlow('ficha')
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
    setStep(Math.min(project.step, createSteps.length - 1))
    setActiveProjectId(project.id)
    setFlow('ficha')
    navigate('criar')
  }

  const loadReferences = useCallback(async (projectId: string | null) => {
    const client = getSupabase()
    if (!client || !projectId) {
      setReferences([])
      setReferenceCount(0)
      return
    }
    const { data } = await client
      .from('project_references')
      .select('note, traits')
      .eq('project_id', projectId)
      .order('sort_order', { ascending: true })
    const list = ((data as { note: string; traits: string[] }[]) ?? []).map((reference) => ({
      note: reference.note,
      traits: Array.isArray(reference.traits) ? reference.traits : [],
    }))
    setReferences(list)
    setReferenceCount(list.length)
  }, [])

  const handleNav = (next: Screen) => (isAdmin && (next === 'criar' || next === 'orcar' || next === 'projetos') ? navigate('pedidos') : !isAdmin && (next === 'pedidos' || next === 'regras' || next === 'perfil') ? navigate('inicio') : next === 'criar' && screen !== 'criar' ? startNew() : navigate(next))

  return (
    <div className={`flex min-h-dvh flex-col bg-surface ${isAdmin ? 'admin-theme' : ''}`}> 
      <AppHeader screen={screen} onNavigate={handleNav} user={user} onSignOut={handleSignOut} isAdmin={isAdmin} />
      <main className="relative flex w-full flex-1 flex-col pb-24 pt-16 md:pb-12">
        <div className="mx-auto flex w-full max-w-6xl flex-col px-4 pb-10 pt-4 md:px-8 md:pt-8">
          {profile?.role === 'cliente' ? (
            (screen === 'inicio' || screen === 'respostas') ? <ClientsScreen focusResponses={screen === 'respostas'} /> : null
          ) : (
            <>
              {screen === 'inicio' && <AdminHomeScreen onNavigate={(next, filter) => { setOrdersFilter(filter ?? 'Todos'); handleNav(next); }} />}{false && (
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
              {screen === 'pedidos' && <OrdersScreen key={ordersFilter} initialFilter={ordersFilter} />}{screen === 'regras' && <RulesScreen />}{screen === 'perfil' && <ProfileScreen />}
            </>
          )}
          {!isAdmin && screen === 'projetos' && (
            <ProjectsScreen
              draft={draft}
              draftTitle={draftTitle}
              step={step}
              onOpen={() => navigate('criar')}
              onNew={startNew}
              onOpenProject={openProject}
            />
          )}
          {!isAdmin && screen === 'criar' && flow === 'ficha' && (
            <CreateScreen
              draft={draft}
              step={step}
              onStepChange={setStep}
              onDraftChange={updateDraft}
              onContinueReferences={async () => {
                await persistProgress(draft, step)
                setFlow('referencias')
              }}
            />
          )}
          {screen === 'criar' && flow === 'referencias' && (
            <ReferencesScreen
              projectId={activeProjectId}
              onBack={() => setFlow('ficha')}
              onContinue={() => {
                loadReferences(activeProjectId)
                setFlow('briefing')
              }}
            />
          )}
          {screen === 'criar' && flow === 'briefing' && (
            <BriefingScreen
              draft={draft}
              projectId={activeProjectId}
              references={references}
              onBack={() => setFlow('referencias')}
              onContinue={(text) => {
                setBriefingText(text)
                setFlow('estimativa')
              }}
            />
          )}
          {screen === 'criar' && flow === 'estimativa' && (
            <EstimateScreen
              draft={draft}
              briefing={briefingText || buildBriefingFallback(draft, references)}
              referenceCount={referenceCount}
              onBack={() => setFlow('briefing')}
              onRequestQuote={(nextEstimates, nextManual) => {
                setEstimates(nextEstimates)
                setManualReview(nextManual)
                setFlow('pedido')
              }}
            />
          )}
          {screen === 'criar' && flow === 'pedido' && (
            <RequestQuoteScreen
              draft={draft}
              projectId={activeProjectId}
              briefing={briefingText || buildBriefingFallback(draft, references)}
              referenceCount={referenceCount}
              estimates={estimates}
              manualReview={manualReview}
              onBack={() => setFlow('estimativa')}
            />
          )}
          {screen === 'valores' && (
            <ValuesScreen draft={draft} onDraftChange={updateDraft} isAdmin={isAdmin} onRequestQuote={() => handleNav('orcar')} />
          )}
          {screen === 'orcar' && <QuoteScreen draft={draft} projectId={activeProjectId} />}
        </div>
      </main>
      <BottomNav screen={screen} onNavigate={handleNav} isAdmin={isAdmin} />
    </div>
  )
}
