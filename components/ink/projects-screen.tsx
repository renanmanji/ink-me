'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import { ChevronRight, Plus, Trash2 } from 'lucide-react'
import { type Draft, createSteps } from '@/lib/ink-data'
import { projectToRow, getSupabase, type ProjectRow } from '@/lib/supabase'
import { useAuth } from './auth-context'
import { ScreenIntro } from './screen-intro'

type Props = {
  draft: Draft
  draftTitle: string
  step: number
  onOpen: () => void
  onNew: () => void
  onOpenProject: (project: ProjectRow) => void
}

const flashImages = ['/flash-serpente.png', '/flash-coracao.png', '/flash-geometria.png']

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'agora mesmo'
  if (minutes < 60) return `Há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Há ${hours}h`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'Há 1 dia' : `Há ${days} dias`
}

export function ProjectsScreen({ draft, draftTitle, step, onOpen, onNew, onOpenProject }: Props) {
  const { user } = useAuth()
  const [projects, setProjects] = useState<ProjectRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const db = getSupabase()

  const load = useCallback(async () => {
    const client = getSupabase()
    if (!client || !user) {
      setProjects([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: fetchError } = await client
      .from('projects')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(50)
    if (fetchError) {
      setError('Não foi possível carregar seus projetos.')
      setProjects([])
    } else {
      setProjects(data ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (user) load()
  }, [load, user])

  const saveCurrent = async () => {
    const client = getSupabase()
    if (!client) return
    setSaving(true)
    setError(null)
    const row = projectToRow({
      title: draftTitle,
      idea: draft.idea,
      meaning: draft.meaning,
      elements: draft.elements,
      avoid: draft.avoid,
      style: draft.style,
      color: draft.color,
      place: draft.place,
      size: draft.size,
      step,
      image: flashImages[0],
    })
    const { error: insertError } = await client.from('projects').insert({ ...row, user_id: user?.id ?? null })
    if (insertError) {
      setError('Não foi possível salvar o projeto.')
    } else {
      await load()
    }
    setSaving(false)
  }

  const removeProject = async (id: string) => {
    const client = getSupabase()
    if (!client) return
    setProjects((current) => current.filter((project) => project.id !== id))
    const { error: deleteError } = await client.from('projects').delete().eq('id', id)
    if (deleteError) {
      setError('Não foi possível excluir o projeto.')
      await load()
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ScreenIntro eyebrow="SEU CADERNO PARTICULAR" title="Projetos guardados." description="Ideias em processo, esperando a hora certa." />
      {error && (
        <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-surface">
          {error}
        </div>
      )}
      {loading ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-20 animate-pulse rounded-xl bg-surface-container-lowest" />
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {projects.map((project, index) => (
            <li key={project.id} className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => onOpenProject(project)}
                className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-surface-container-lowest p-3 text-left shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99]"
              >
                <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-surface-container">
                  <Image src={project.image} alt="" fill sizes="64px" className="object-cover" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-mono text-label-sm font-bold uppercase text-primary">
                    PROJETO #{String(projects.length - index).padStart(2, '0')}
                  </span>
                  <span className="truncate font-serif text-headline-sm font-semibold text-on-surface group-hover:text-primary">
                    {project.title}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="block h-1.5 w-20 overflow-hidden rounded-full bg-surface-container">
                      <span
                        className="block h-full rounded-full bg-primary-container"
                        style={{ width: `${((project.step + 1) / createSteps.length) * 100}%` }}
                      />
                    </span>
                    <span className="truncate font-mono text-label-sm text-on-surface-variant">
                      Etapa {project.step + 1}/{createSteps.length} · {timeAgo(project.updated_at)}
                    </span>
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-outline transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => removeProject(project.id)}
                aria-label={`Excluir projeto ${project.title}`}
                className="flex w-10 items-center justify-center rounded-xl text-outline transition-colors hover:bg-error-container/10 hover:text-primary"
              >
                <Trash2 className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onNew}
          className="flex items-center justify-center gap-2 self-start rounded-lg bg-primary-container px-6 py-3.5 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
        >
          <Plus className="size-5" aria-hidden="true" /> Nova ideia
        </button>
        <button
          type="button"
          onClick={saveCurrent}
          disabled={saving}
          className="flex items-center justify-center gap-2 self-start rounded-lg border-2 border-primary/40 px-6 py-3.5 font-mono text-label-lg font-bold uppercase tracking-wider text-primary transition-all hover:-translate-y-0.5 hover:bg-primary-fixed/40 active:scale-95 disabled:opacity-50"
        >
          {saving ? 'Salvando…' : 'Salvar ideia atual'}
        </button>
      </div>
    </div>
  )
}
