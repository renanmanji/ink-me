import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

export function getMissingSupabaseVars(): string[] { const missing: string[] = []; if (!process.env.NEXT_PUBLIC_SUPABASE_URL) missing.push('NEXT_PUBLIC_SUPABASE_URL'); if (!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) missing.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (ou NEXT_PUBLIC_SUPABASE_ANON_KEY)'); return missing } export function getSupabase(): SupabaseClient | null {
  if (client) return client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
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
  estimate_min: number | null
  estimate_max: number | null; artist_response: string | null; artist_final_value: number | null; needs_in_person: boolean | null
  hours: number
  status: 'Enviada' | 'Em análise' | 'Respondida'
  manual_review: boolean
  recipient_id: string | null
  briefing: string
  reference_count: number
  availability: string
  created_at: string
}

export type QuoteRuleRow = {
  id: string
  artist_id: string
  style: string
  size_min_cm: number
  size_max_cm: number
  price_min: number
  price_max: number
  place: string | null
  complexity: 'simples' | 'media' | 'complexa' | 'qualquer'
  color_mode: 'preto_e_cinza' | 'colorido' | 'qualquer'
  manual_review_only: boolean
  active: boolean
  created_at: string
  updated_at: string
}

export type ProjectReferenceRow = {
  id: string
  project_id: string
  owner_id: string
  storage_path: string
  sort_order: number
  note: string
  traits: string[]
  created_at: string
}

export type BriefingRow = {
  id: string
  project_id: string
  owner_id: string
  prompt: string
  notes: string
  created_at: string
  updated_at: string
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
