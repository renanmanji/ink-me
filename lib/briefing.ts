import { type Draft, findRegion } from './ink-data'

export function buildBriefingFallback(
  draft: Draft,
  references: { note: string; traits: string[] }[],
  promptOverride?: string,
  notesOverride?: string,
): string {
  const prompt = promptOverride?.trim() || draft.idea.trim() || 'A definir com o artista.'
  const lines = [
    `PROMPT`,
    prompt,
    ``,
    `ESTILO: ${draft.style}`,
    `TINTA: ${draft.color}`,
    `LOCAL: ${draft.place} · ${draft.size} cm (caimento ${findRegion(draft.place).curvature.toLowerCase()})`,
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
  if (notesOverride?.trim()) lines.push(``, `OBSERVAÇÕES: ${notesOverride}`)
  return lines.join('\n')
}
