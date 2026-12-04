export type Screen = 'inicio' | 'projetos' | 'criar' | 'valores' | 'orcar'

export type TattooStyle = 'Fine line' | 'Old School' | 'Blackwork' | 'Dotwork' | 'Realismo'
export type BodyPlace = 'Antebraço' | 'Panturrilha' | 'Ombro' | 'Costas' | 'Costela' | 'Mão'

export type Draft = {
  idea: string
  meaning: string
  elements: string[]
  avoid: string
  style: TattooStyle
  place: BodyPlace
  size: number
}

export const screenTitles: Record<Screen, string> = {
  inicio: 'Início',
  projetos: 'Projetos',
  criar: 'Criar',
  valores: 'Valores',
  orcar: 'Orçar',
}

export type Flash = {
  id: string
  title: string
  label: string
  image: string
  alt: string
  place: BodyPlace
  size: number
  hours: string
  ink: string
  style: TattooStyle
  tape: 'neutral' | 'blush'
  tapeRotation: string
  highlight?: boolean
}

export const flashes: Flash[] = [
  {
    id: 'serpente',
    title: 'Serpente & Florais',
    label: 'Fine Line • Micro',
    image: '/flash-serpente.png',
    alt: 'Flash de serpente botânica entrelaçada com peônias em traço fino',
    place: 'Antebraço',
    size: 14,
    hours: '~3h sessão',
    ink: 'Nanquim puro',
    style: 'Fine line',
    tape: 'neutral',
    tapeRotation: 'rotate-1 group-hover:rotate-3',
  },
  {
    id: 'coracao',
    title: 'Coração & Adaga',
    label: 'Old School Bold',
    image: '/flash-coracao.png',
    alt: 'Flash old school de coração sagrado atravessado por uma adaga com chamas',
    place: 'Panturrilha',
    size: 18,
    hours: '~4h sessão',
    ink: 'Traço 9RL',
    style: 'Old School',
    tape: 'blush',
    tapeRotation: '-rotate-2 group-hover:-rotate-6',
    highlight: true,
  },
  {
    id: 'geometria',
    title: 'Geometria Solar',
    label: 'Dotwork & Sacred',
    image: '/flash-geometria.png',
    alt: 'Mandala de geometria sagrada em pontilhismo com fases da lua',
    place: 'Ombro',
    size: 12,
    hours: '~2.5h sessão',
    ink: 'Pontilhismo 3RL',
    style: 'Dotwork',
    tape: 'neutral',
    tapeRotation: 'rotate-2 group-hover:rotate-6',
  },
]

export const styles: TattooStyle[] = ['Fine line', 'Old School', 'Blackwork', 'Dotwork', 'Realismo']
export const places: BodyPlace[] = ['Antebraço', 'Panturrilha', 'Ombro', 'Costas', 'Costela', 'Mão']

export const createSteps = ['Ideia', 'Anatomia', 'Estilo', 'Revisão', 'Estimativa'] as const

export const howItWorks = [
  {
    title: 'Descreva sua ideia sem clichês',
    text: 'Guie nosso assistente com sentimentos, memórias e estilos artísticos específicos (Fine line, Old School, Blackwork).',
  },
  {
    title: 'Ajuste anatomia e medidas reais',
    text: 'Selecione o local do corpo e veja a régua milimétrica real para um caimento orgânico impecável.',
  },
  {
    title: 'Orçamento direto com artistas locais',
    text: 'Receba a ficha técnica completa pronta para enviar a tatuadores do seu bairro com estimativa justa de horas.',
  },
]

const styleRate: Record<TattooStyle, number> = {
  'Fine line': 32,
  'Old School': 38,
  Blackwork: 42,
  Dotwork: 40,
  Realismo: 55,
}

const placeFactor: Record<BodyPlace, number> = {
  Antebraço: 1,
  Panturrilha: 1,
  Ombro: 1.05,
  Costas: 1.1,
  Costela: 1.3,
  Mão: 1.25,
}

export function estimate(draft: Pick<Draft, 'style' | 'place' | 'size'>) {
  const base = Math.max(250, draft.size * styleRate[draft.style] * placeFactor[draft.place])
  const hours = Math.max(1, Math.round(draft.size * 0.2 * placeFactor[draft.place] * 2) / 2)
  const round = (value: number) => Math.round(value / 10) * 10
  return { min: round(base * 0.8), max: round(base * 1.25), hours }
}

export const brl = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
