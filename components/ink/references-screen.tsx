'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react'
import { getSupabase, type ProjectReferenceRow } from '@/lib/supabase'
import { useAuth } from './auth-context'
import { ScreenIntro } from './screen-intro'

const traitOptions = ['Traço', 'Sombra', 'Cor', 'Textura']

type Props = {
  projectId: string | null
  onBack: () => void
  onContinue: (referenceCount: number) => void
}

export function ReferencesScreen({ projectId, onBack, onContinue }: Props) {
  const { user } = useAuth()
  const [references, setReferences] = useState<ProjectReferenceRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    const client = getSupabase()
    if (!client || !projectId) {
      setReferences([])
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error: fetchError } = await client
      .from('project_references')
      .select('*')
      .eq('project_id', projectId)
      .order('sort_order', { ascending: true })
    if (fetchError) setError('Não foi possível carregar as referências.')
    else setReferences((data as ProjectReferenceRow[]) ?? [])
    setLoading(false)
  }, [projectId])

  useEffect(() => {
    load()
  }, [load])

  const upload = async (files: FileList | null) => {
    const client = getSupabase()
    if (!client || !user || !projectId || !files || files.length === 0) return
    setUploading(true)
    setError(null)
    for (const file of Array.from(files)) {
      const path = `${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_')}`
      const { error: upError } = await client.storage.from('references').upload(path, file, {
        contentType: file.type,
      })
      if (upError) {
        setError('Falha ao enviar a imagem: ' + upError.message)
        continue
      }
      const { error: insertError } = await client.from('project_references').insert({
        project_id: projectId,
        storage_path: path,
        sort_order: references.length,
      })
      if (insertError) {
        setError('Falha ao registrar a referência no mural.')
        await client.storage.from('references').remove([path])
      }
    }
    await load()
    setUploading(false)
  }

  const saveReference = async (id: string, patch: { note?: string; traits?: string[] }) => {
    const client = getSupabase()
    if (!client) return
    setReferences((current) => current.map((reference) => (reference.id === id ? { ...reference, ...patch } : reference)))
    const { error: saveError } = await client.from('project_references').update(patch).eq('id', id)
    if (saveError) setError('Não foi possível salvar a anotação.')
  }

  const move = async (index: number, direction: -1 | 1) => {
    const client = getSupabase()
    if (!client) return
    const next = [...references]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setReferences(next)
    const order = next.map((reference, position) => ({ id: reference.id, sort_order: position }))
    for (const item of order) {
      await client.from('project_references').update({ sort_order: item.sort_order }).eq('id', item.id)
    }
  }

  const remove = async (reference: ProjectReferenceRow) => {
    const client = getSupabase()
    if (!client) return
    setReferences((current) => current.filter((item) => item.id !== reference.id))
    const { error: removeError } = await client.from('project_references').delete().eq('id', reference.id)
    if (removeError) {
      setError('Não foi possível remover a referência.')
      await load()
      return
    }
    await client.storage.from('references').remove([reference.storage_path])
  }

  const signedUrl = async (path: string) => {
    const client = getSupabase()
    if (!client) return null
    const { data } = await client.storage.from('references').createSignedUrl(path, 3600)
    return data?.signedUrl ?? null
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <ScreenIntro
        eyebrow="MURAL DE REFERÊNCIAS VISUAIS"
        title="Imagens que guiam o traço."
        description="Adicione fotos, anote o que aproveitar de cada uma e organize a ordem que faz sentido para o artista."
      />
      {error && (
        <div role="alert" className="rounded-lg bg-error-container px-4 py-3 text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {!projectId && (
        <p className="rounded-lg bg-surface-container-low p-4 text-body-sm text-on-surface-variant">
          Salve o projeto antes de adicionar referências — o mural fica guardado junto dele.
        </p>
      )}
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          upload(event.target.files)
          event.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        disabled={!projectId || uploading}
        className="flex items-center justify-center gap-2 self-start rounded-lg bg-primary-container px-6 py-3.5 font-mono text-label-lg font-bold uppercase tracking-wider text-on-primary shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-95 disabled:opacity-50"
      >
        <ImagePlus className="size-5" aria-hidden="true" />
        {uploading ? 'Enviando…' : 'Adicionar referências'}
      </button>

      {loading ? (
        <div className="h-32 animate-pulse rounded-xl bg-surface-container-lowest" />
      ) : references.length === 0 ? (
        <p className="rounded-xl bg-surface-container-low p-6 text-body-sm text-on-surface-variant">
          Nenhuma referência ainda. Adicione fotos de traços, sombras ou texturas que você gosta.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {references.map((reference, index) => (
            <li key={reference.id} className="flex gap-3 rounded-xl bg-surface-container-lowest p-3 shadow-sm">
              <ReferenceThumb path={reference.storage_path} signedUrl={signedUrl} />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <input
                  value={reference.note}
                  onChange={(event) =>
                    setReferences((current) =>
                      current.map((item) => (item.id === reference.id ? { ...item, note: event.target.value } : item)),
                    )
                  }
                  onBlur={(event) => saveReference(reference.id, { note: event.target.value })}
                  placeholder="O que aproveitar dessa imagem?"
                  className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low px-3 py-2 text-body-sm text-on-surface placeholder:text-outline focus:outline-2 focus:outline-primary"
                />
                <div className="flex flex-wrap gap-1.5">
                  {traitOptions.map((trait) => {
                    const active = reference.traits.includes(trait)
                    return (
                      <button
                        key={trait}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          saveReference(reference.id, {
                            traits: active ? reference.traits.filter((t) => t !== trait) : [...reference.traits, trait],
                          })
                        }
                        className={`rounded border px-2.5 py-1 font-mono text-label-sm uppercase transition-all ${
                          active
                            ? 'border-primary bg-primary-fixed/50 font-bold text-primary'
                            : 'border-outline-variant/40 text-on-surface-variant hover:border-outline'
                        }`}
                      >
                        {trait}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label="Mover para cima"
                  className="flex size-8 items-center justify-center rounded text-outline hover:bg-surface-container hover:text-primary disabled:opacity-30"
                >
                  <ArrowUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === references.length - 1}
                  aria-label="Mover para baixo"
                  className="flex size-8 items-center justify-center rounded text-outline hover:bg-surface-container hover:text-primary disabled:opacity-30"
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(reference)}
                  aria-label="Remover referência"
                  className="flex size-8 items-center justify-center rounded text-outline hover:bg-error-container/10 hover:text-primary"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg px-3 py-2 font-mono text-label-md uppercase text-on-surface-variant transition-colors hover:bg-surface-container"
        >
          Voltar
        </button>
        <button
          type="button"
          onClick={() => onContinue(references.length)}
          disabled={!projectId}
          className="rounded-lg bg-primary px-5 py-2.5 font-mono text-label-md font-bold uppercase text-on-primary shadow-sm transition-all hover:bg-primary-container active:scale-95 disabled:opacity-40"
        >
          Continuar para Prompt & Briefing
        </button>
      </div>
    </div>
  )
}

function ReferenceThumb({
  path,
  signedUrl,
}: {
  path: string
  signedUrl: (path: string) => Promise<string | null>
}) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    signedUrl(path).then(setUrl)
  }, [path, signedUrl])
  if (!url) return <span className="size-20 shrink-0 animate-pulse rounded-lg bg-surface-container" />
  return (
    <span className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-surface-container">
      <Image src={url} alt="Referência visual" fill sizes="80px" className="object-cover" unoptimized />
    </span>
  )
}
