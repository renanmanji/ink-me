import type { Draft } from './ink-data'
import type { QuoteRuleRow } from './supabase'

export type RuleMatch = {
  rule: QuoteRuleRow
  artistName: string
}

export type ArtistEstimate = {
  artistId: string
  artistName: string
  min: number
  max: number
  criteria: string[]; source?: 'rule' | 'default'
  ruleId?: string
}

export type ManualReviewArtist = {
  artistId: string
  artistName: string
  ruleId?: string
  reason: string
}

export type EstimateResult = {
  estimates: ArtistEstimate[]
  manualReview: ManualReviewArtist[]
}

const colorModeFor = (color: Draft['color']): 'preto_e_cinza' | 'colorido' =>
  color === 'Colorido' ? 'colorido' : 'preto_e_cinza'

export function matchRule(rule: QuoteRuleRow, draft: Draft): { match: boolean; manual: boolean; reason: string } {
  if (!rule.active) return { match: false, manual: false, reason: '' }
  const size = Number(draft.size)
  if (size < Number(rule.size_min_cm) || size > Number(rule.size_max_cm)) {
    return { match: false, manual: false, reason: '' }
  }
  if (rule.style !== draft.style) return { match: false, manual: false, reason: '' }
  if (rule.place && rule.place !== draft.place) return { match: false, manual: false, reason: '' }
  if (rule.color_mode !== 'qualquer' && rule.color_mode !== colorModeFor(draft.color)) {
    return { match: false, manual: false, reason: '' }
  }
  if (rule.manual_review_only) {
    return { match: true, manual: true, reason: 'Este artista prefere avaliar esse tipo de pedido pessoalmente.' }
  }
  return { match: true, manual: false, reason: '' }
}

export const DEFAULT_ESTIMATE_MIN = 200; export const DEFAULT_ESTIMATE_MAX = 1000; export function computeEstimates(
  draft: Draft,
  rules: QuoteRuleRow[],
  artistNames: Record<string, string>, artistIds: string[] = [],
): EstimateResult {
  const estimates: ArtistEstimate[] = []
  const manualReview: ManualReviewArtist[] = []
  const seenArtists = new Set<string>()

  for (const rule of rules) {
    const { match, manual, reason } = matchRule(rule, draft)
    if (!match || seenArtists.has(rule.artist_id)) continue
    const artistName = artistNames[rule.artist_id] ?? 'Artista'
    if (manual) {
      manualReview.push({ artistId: rule.artist_id, artistName, ruleId: rule.id, reason })
      seenArtists.add(rule.artist_id)
      continue
    }
    const scale = (Number(draft.size) - Number(rule.size_min_cm)) / Math.max(1, Number(rule.size_max_cm) - Number(rule.size_min_cm))
    const spread = (Number(rule.price_max) - Number(rule.price_min)) * 0.25
    const mid = Number(rule.price_min) + (Number(rule.price_max) - Number(rule.price_min)) * Math.min(1, Math.max(0, scale))
    const min = Math.round((mid - spread) / 10) * 10
    const max = Math.round((mid + spread) / 10) * 10
    const criteria = [
      rule.style,
      `${Number(rule.size_min_cm)}–${Number(rule.size_max_cm)} cm`,
      rule.place ? rule.place : 'Qualquer região',
      rule.complexity === 'qualquer' ? 'Complexidade qualquer' : `Complexidade ${rule.complexity}`,
      rule.color_mode === 'qualquer' ? 'Qualquer cor' : rule.color_mode === 'colorido' ? 'Colorido' : 'Preto e Cinza',
    ]
    estimates.push({ artistId: rule.artist_id, artistName, min, max, criteria, ruleId: rule.id, source: 'rule' })
    seenArtists.add(rule.artist_id)
  }

  for (const artistId of artistIds) { if (!seenArtists.has(artistId)) { estimates.push({ artistId, artistName: artistNames[artistId] ?? 'Artista', ...sizeBasedEstimate(Number(draft.size)), criteria: ['Faixa calculada pelo tamanho'], ruleId: undefined, source: 'default' }); seenArtists.add(artistId) } } estimates.sort((a, b) => a.min - b.min)
  return { estimates, manualReview }
}

export function buildBriefing(
  draft: Draft,
  references: { note: string; traits: string[] }[],
  prompt: string,
): string {
  const lines = [
    `BRIEFING — INK ME`,
    ``,
    `PROMPT`,
    prompt.trim() || draft.idea.trim() || 'A definir com o artista.',
    ``,
    `ESTILO: ${draft.style}`,
    `TINTA: ${draft.color}`,
    `LOCAL: ${draft.place} · ${draft.size} cm`,
  ]
  if (draft.elements.length > 0) lines.push(`ELEMENTOS: ${draft.elements.join(', ')}`)
  if (draft.meaning.trim()) lines.push(`SIGNIFICADO: ${draft.meaning}`)
  if (draft.avoid.trim()) lines.push(`EVITAR: ${draft.avoid}`)
  if (references.length > 0) {
    lines.push(``, `REFERÊNCIAS (${references.length})`)
    references.forEach((reference, index) => {
      const traits = reference.traits.length > 0 ? ` — aproveitar: ${reference.traits.join(', ')}` : ''
      lines.push(`${index + 1}. ${reference.note || 'sem anotação'}${traits}`)
    })
  }
  return lines.join('\n')
}

export function parseSizeCm(size: string | number | null | undefined): number { const n = typeof size === 'number' ? size : parseFloat(String(size ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 14; } export function sizeBasedEstimate(sizeCm: number, priceMin = DEFAULT_ESTIMATE_MIN, priceMax = DEFAULT_ESTIMATE_MAX) { const size = Math.min(30, Math.max(3, sizeCm || 14)); const scale = (size - 3) / 27; const mid = priceMin + (priceMax - priceMin) * scale; const spread = (priceMax - priceMin) * 0.15; const round10 = (v: number) => Math.max(10, Math.round(v / 10) * 10); return { min: round10(mid - spread), max: round10(mid + spread) }; } export function displayEstimateForOrder(order: { estimate_min?: number | null; estimate_max?: number | null; size?: string | number | null }) { const min = Number(order.estimate_min ?? 0); const max = Number(order.estimate_max ?? 0); if (!min || !max || (min === DEFAULT_ESTIMATE_MIN && max === DEFAULT_ESTIMATE_MAX)) return sizeBasedEstimate(parseSizeCm(order.size)); return { min, max }; }
