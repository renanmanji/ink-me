import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Configuração do Supabase ausente (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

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
