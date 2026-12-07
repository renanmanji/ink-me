import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

export function getSupabase(): SupabaseClient | null {
  if (client) return client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  client = createClient(url, key)
  return client
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const c = getSupabase()
    if (!c) {
      throw new Error('Banco de dados não configurado neste ambiente.')
    }
    return c[prop as keyof SupabaseClient]
  },
})

export type ProjectRow = {
  id: string
  title: string
  idea: string
  meaning: string
  elements: string[]
  avoid: string
  style: string
  color: string
  place: string
  size: number
  step: number
  image: string
  created_at: string
  updated_at: string
}

export type QuoteRequestRow = {
  id: string
  project_id: string | null
  name: string
  city: string
  notes: string
  style: string
  color: string
  place: string
  size: number
  estimate_min: number
  estimate_max: number
  hours: number
  created_at: string
}

export function projectToRow(project: {
  title: string
  idea: string
  meaning: string
  elements: string[]
  avoid: string
  style: string
  color: string
  place: string
  size: number
  step: number
  image: string
}) {
  return {
    title: project.title,
    idea: project.idea,
    meaning: project.meaning,
    elements: JSON.stringify(project.elements),
    avoid: project.avoid,
    style: project.style,
    color: project.color,
    place: project.place,
    size: project.size,
    step: project.step,
    image: project.image,
  }
}
