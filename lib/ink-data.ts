export type Screen = 'inicio' | 'projetos' | 'criar' | 'valores' | 'orcar' | 'regras' | 'pedidos' | 'perfil' | 'respostas'

export type TattooStyle =
  | 'Fine line'
  | 'Old School'
  | 'Blackwork'
  | 'Dotwork'
  | 'Realismo'
  | 'Tribal'
  | 'New School'
  | 'Aquarela'
  | 'Anime'
  | 'Neotradicional'

export type InkColor = 'Preto e Cinza' | 'Colorido' | 'Blackwork'

export type BodyView = 'frente' | 'costas'

export type BodySegment =
  | 'head'
  | 'neck'
  | 'chest'
  | 'abdomen'
  | 'pelvis'
  | 'upperArmL'
  | 'upperArmR'
  | 'elbowL'
  | 'elbowR'
  | 'forearmL'
  | 'forearmR'
  | 'handL'
  | 'handR'
  | 'thighL'
  | 'thighR'
  | 'kneeL'
  | 'kneeR'
  | 'shinL'
  | 'shinR'
  | 'footL'
  | 'footR'
  | 'shoulderL'
  | 'shoulderR'

export type BodyRegion = {
  label: string
  view: BodyView
  x: number
  y: number
  segment?: BodySegment
  sensitivity: 1 | 2 | 3 | 4 | 5
  curvature: string
  factor: number
}

export type BodyPlace = string

export type Draft = {
  idea: string
  meaning: string
  elements: string[]
  avoid: string
  style: TattooStyle
  color: InkColor
  place: BodyPlace
  size: number
}

export const screenTitles: Record<Screen, string> = {
  inicio: 'Início',
  projetos: 'Projetos',
  criar: 'Criar',
  valores: 'Valores',
  orcar: 'Orçar',
  regras: 'Regras', pedidos: 'Pedidos', perfil: 'Perfil', respostas: 'Respostas',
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
    place: 'Antebraço Esquerdo',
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
    place: 'Panturrilha Direita',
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
    place: 'Ombro Direito',
    size: 12,
    hours: '~2.5h sessão',
    ink: 'Pontilhismo 3RL',
    style: 'Dotwork',
    tape: 'neutral',
    tapeRotation: 'rotate-2 group-hover:rotate-6',
  },
]

export type StyleInfo = {
  name: TattooStyle
  description: string
  needle: string
  image: string
  alt: string
  rate: number
}

export const styleCatalog: StyleInfo[] = [
  { name: 'Fine line', description: 'Linhas ultrafinas e precisão cirúrgica de microagulha.', needle: '3RL', image: '/flash-serpente.png', alt: 'Serpente com peônias em traço fino', rate: 32 },
  { name: 'Old School', description: 'Contorno grosso, cores chapadas e ícones clássicos.', needle: '9RL', image: '/flash-coracao.png', alt: 'Coração sagrado com adaga no estilo old school', rate: 38 },
  { name: 'Neotradicional', description: 'Base clássica com mais volume, ornamentos e paleta rica.', needle: '7RL', image: '/style-neotradicional.png', alt: 'Cabeça de lobo emoldurada por rosas e joias', rate: 46 },
  { name: 'Blackwork', description: 'Sombreamento sólido e blocos pretos de alto contraste.', needle: '11M', image: '/style-blackwork.png', alt: 'Mariposa com preenchimento preto e padrões geométricos', rate: 42 },
  { name: 'Tribal', description: 'Curvas fluidas e pontas marcantes em preto sólido.', needle: '14M', image: '/style-tribal.png', alt: 'Bracelete tribal polinésio em preto sólido', rate: 36 },
  { name: 'Dotwork', description: 'Pontilhismo e geometria sagrada construídos ponto a ponto.', needle: '3RL', image: '/flash-geometria.png', alt: 'Mandala de geometria sagrada em pontilhismo', rate: 40 },
  { name: 'Realismo', description: 'Volume fotográfico com transições suaves de sombra.', needle: '9RM', image: '/style-realismo.png', alt: 'Rosto de leão em realismo preto e cinza', rate: 55 },
  { name: 'Aquarela', description: 'Manchas, respingos e degradês que imitam tinta na água.', needle: '15RM', image: '/style-aquarela.png', alt: 'Beija-flor com manchas de aquarela', rate: 48 },
  { name: 'New School', description: 'Proporções exageradas, cartoon e cores saturadas.', needle: '9RL', image: '/style-newschool.png', alt: 'Coruja cartunesca com olhos grandes e cores vivas', rate: 44 },
  { name: 'Anime', description: 'Personagens expressivos com traço limpo de animação.', needle: '5RL', image: '/style-anime.png', alt: 'Espírito de raposa em traço de anime', rate: 45 },
]

export const styles: TattooStyle[] = styleCatalog.map((style) => style.name)

export const inkColors: { name: InkColor; description: string; factor: number }[] = [
  { name: 'Preto e Cinza', description: 'Diluições de preto para sombras suaves.', factor: 1.05 },
  { name: 'Colorido', description: 'Paleta completa com pigmentos saturados.', factor: 1.2 },
  { name: 'Blackwork', description: 'Somente preto sólido, sem diluição.', factor: 1 },
]

export const bodyRegions: BodyRegion[] = [
  { label: 'Pescoço', view: 'frente', x: 100, y: 67, segment: 'neck', sensitivity: 4, curvature: 'Alta (cilíndrica)', factor: 1.3 },
  { label: 'Peitoral', view: 'frente', x: 100, y: 108, segment: 'chest', sensitivity: 3, curvature: 'Baixa (plana)', factor: 1.05 },
  { label: 'Ombro Direito', view: 'frente', x: 60, y: 86, segment: 'shoulderL', sensitivity: 2, curvature: 'Média (arredondada)', factor: 1.05 },
  { label: 'Ombro Esquerdo', view: 'frente', x: 140, y: 86, segment: 'shoulderR', sensitivity: 2, curvature: 'Média (arredondada)', factor: 1.05 },
  { label: 'Bíceps Direito', view: 'frente', x: 53, y: 128, segment: 'upperArmL', sensitivity: 2, curvature: 'Média (cilíndrica)', factor: 1 },
  { label: 'Bíceps Esquerdo', view: 'frente', x: 147, y: 128, segment: 'upperArmR', sensitivity: 2, curvature: 'Média (cilíndrica)', factor: 1 },
  { label: 'Cotovelo Direito', view: 'frente', x: 46, y: 170, segment: 'elbowL', sensitivity: 5, curvature: 'Muito alta (articulação)', factor: 1.35 },
  { label: 'Cotovelo Esquerdo', view: 'frente', x: 154, y: 170, segment: 'elbowR', sensitivity: 5, curvature: 'Muito alta (articulação)', factor: 1.35 },
  { label: 'Antebraço Direito', view: 'frente', x: 41, y: 208, segment: 'forearmL', sensitivity: 3, curvature: 'Alta (cilíndrica)', factor: 1 },
  { label: 'Antebraço Esquerdo', view: 'frente', x: 159, y: 208, segment: 'forearmR', sensitivity: 3, curvature: 'Alta (cilíndrica)', factor: 1 },
  { label: 'Mão Direita', view: 'frente', x: 35, y: 262, segment: 'handL', sensitivity: 5, curvature: 'Muito alta (ossos finos)', factor: 1.25 },
  { label: 'Mão Esquerda', view: 'frente', x: 165, y: 262, segment: 'handR', sensitivity: 5, curvature: 'Muito alta (ossos finos)', factor: 1.25 },
  { label: 'Costela', view: 'frente', x: 120, y: 150, sensitivity: 5, curvature: 'Média (sobre ossos)', factor: 1.3 },
  { label: 'Abdômen', view: 'frente', x: 100, y: 190, segment: 'abdomen', sensitivity: 4, curvature: 'Baixa (pele elástica)', factor: 1.15 },
  { label: 'Coxa Direita', view: 'frente', x: 84, y: 285, segment: 'thighL', sensitivity: 2, curvature: 'Baixa (ampla)', factor: 1 },
  { label: 'Coxa Esquerda', view: 'frente', x: 116, y: 285, segment: 'thighR', sensitivity: 2, curvature: 'Baixa (ampla)', factor: 1 },
  { label: 'Joelho Direito', view: 'frente', x: 82, y: 335, segment: 'kneeL', sensitivity: 5, curvature: 'Muito alta (articulação)', factor: 1.35 },
  { label: 'Joelho Esquerdo', view: 'frente', x: 118, y: 335, segment: 'kneeR', sensitivity: 5, curvature: 'Muito alta (articulação)', factor: 1.35 },
  { label: 'Canela Direita', view: 'frente', x: 81, y: 378, segment: 'shinL', sensitivity: 4, curvature: 'Alta (sobre o osso)', factor: 1.15 },
  { label: 'Canela Esquerda', view: 'frente', x: 119, y: 378, segment: 'shinR', sensitivity: 4, curvature: 'Alta (sobre o osso)', factor: 1.15 },
  { label: 'Pé Direito', view: 'frente', x: 76, y: 432, segment: 'footL', sensitivity: 5, curvature: 'Muito alta (ossos finos)', factor: 1.3 },
  { label: 'Pé Esquerdo', view: 'frente', x: 124, y: 432, segment: 'footR', sensitivity: 5, curvature: 'Muito alta (ossos finos)', factor: 1.3 },
  { label: 'Nuca', view: 'costas', x: 100, y: 67, segment: 'neck', sensitivity: 3, curvature: 'Média (cilíndrica)', factor: 1.1 },
  { label: 'Costas (Superior)', view: 'costas', x: 100, y: 112, segment: 'chest', sensitivity: 3, curvature: 'Baixa (ampla)', factor: 1.1 },
  { label: 'Escápula Esquerda', view: 'costas', x: 78, y: 104, sensitivity: 3, curvature: 'Média (sobre osso)', factor: 1.1 },
  { label: 'Escápula Direita', view: 'costas', x: 122, y: 104, sensitivity: 3, curvature: 'Média (sobre osso)', factor: 1.1 },
  { label: 'Tríceps Esquerdo', view: 'costas', x: 53, y: 128, segment: 'upperArmL', sensitivity: 2, curvature: 'Média (cilíndrica)', factor: 1 },
  { label: 'Tríceps Direito', view: 'costas', x: 147, y: 128, segment: 'upperArmR', sensitivity: 2, curvature: 'Média (cilíndrica)', factor: 1 },
  { label: 'Cotovelo Esquerdo (Ponta)', view: 'costas', x: 46, y: 170, segment: 'elbowL', sensitivity: 5, curvature: 'Muito alta (articulação)', factor: 1.4 },
  { label: 'Cotovelo Direito (Ponta)', view: 'costas', x: 154, y: 170, segment: 'elbowR', sensitivity: 5, curvature: 'Muito alta (articulação)', factor: 1.4 },
  { label: 'Lombar', view: 'costas', x: 100, y: 195, segment: 'abdomen', sensitivity: 4, curvature: 'Baixa (plana)', factor: 1.1 },
  { label: 'Posterior da Coxa Esquerda', view: 'costas', x: 84, y: 285, segment: 'thighL', sensitivity: 3, curvature: 'Baixa (ampla)', factor: 1 },
  { label: 'Posterior da Coxa Direita', view: 'costas', x: 116, y: 285, segment: 'thighR', sensitivity: 3, curvature: 'Baixa (ampla)', factor: 1 },
  { label: 'Dobra do Joelho Esquerdo', view: 'costas', x: 82, y: 335, segment: 'kneeL', sensitivity: 5, curvature: 'Muito alta (articulação)', factor: 1.35 },
  { label: 'Dobra do Joelho Direito', view: 'costas', x: 118, y: 335, segment: 'kneeR', sensitivity: 5, curvature: 'Muito alta (articulação)', factor: 1.35 },
  { label: 'Panturrilha Esquerda', view: 'costas', x: 81, y: 378, segment: 'shinL', sensitivity: 2, curvature: 'Média (muscular)', factor: 1 },
  { label: 'Panturrilha Direita', view: 'costas', x: 119, y: 378, segment: 'shinR', sensitivity: 2, curvature: 'Média (muscular)', factor: 1 },
  { label: 'Tornozelo Esquerdo', view: 'costas', x: 79, y: 418, sensitivity: 5, curvature: 'Muito alta (ossos finos)', factor: 1.3 },
  { label: 'Tornozelo Direito', view: 'costas', x: 121, y: 418, sensitivity: 5, curvature: 'Muito alta (ossos finos)', factor: 1.3 },
  { label: 'Calcanhar Esquerdo', view: 'costas', x: 76, y: 434, segment: 'footL', sensitivity: 5, curvature: 'Alta (sobre o osso)', factor: 1.3 },
  { label: 'Calcanhar Direito', view: 'costas', x: 124, y: 434, segment: 'footR', sensitivity: 5, curvature: 'Alta (sobre o osso)', factor: 1.3 },
]

export const places: BodyPlace[] = bodyRegions.map((region) => region.label)

export const findRegion = (label: BodyPlace) => bodyRegions.find((region) => region.label === label) ?? bodyRegions[9]

export const createSteps = ['Ideia', 'Anatomia', 'Estilo', 'Revisão'] as const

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

export function estimate(draft: Pick<Draft, 'style' | 'place' | 'size'> & { color?: InkColor }) {
  const rate = styleCatalog.find((style) => style.name === draft.style)?.rate ?? 40
  const placeFactor = findRegion(draft.place).factor
  const colorFactor = inkColors.find((ink) => ink.name === draft.color)?.factor ?? 1
  const base = Math.max(250, draft.size * rate * placeFactor * colorFactor)
  const hours = Math.max(1, Math.round(draft.size * 0.2 * placeFactor * colorFactor * 2) / 2)
  const round = (value: number) => Math.round(value / 10) * 10
  return { min: round(base * 0.8), max: round(base * 1.25), hours }
}

export const brl = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
