import { BookOpen, Calculator, Inbox, Mail, MessagesSquare, PenTool, ReceiptText, UserRound, WandSparkles, type LucideIcon } from 'lucide-react'
import type { Screen } from '@/lib/ink-data'

export type NavItem = { id: Screen; label: string; icon: LucideIcon; badge?: string }

// Navegação do cliente: descobrir, criar projeto e pedir orçamento.
export const clientNavItems: NavItem[] = [
  { id: 'inicio', label: 'Início', icon: BookOpen },
  { id: 'projetos', label: 'Projetos', icon: PenTool, badge: '3' },
  { id: 'criar', label: 'Criar', icon: WandSparkles },
  { id: 'valores', label: 'Valores', icon: Calculator },
  { id: 'orcar', label: 'Orçar', icon: Mail }, { id: 'respostas', label: 'Respostas', icon: MessagesSquare },
]

// Navegação do tatuador (admin): gestão, sem criar projeto nem pedir orçamento.
export const adminNavItems: NavItem[] = [
  { id: 'inicio', label: 'Início', icon: BookOpen },
  { id: 'pedidos', label: 'Pedidos', icon: Inbox },
  { id: 'regras', label: 'Regras', icon: ReceiptText },
  { id: 'valores', label: 'Valores', icon: Calculator },
  { id: 'perfil', label: 'Perfil', icon: UserRound },
]

// Compatibilidade com imports antigos.
export const navItems: NavItem[] = [...clientNavItems, { id: 'regras', label: 'Regras', icon: ReceiptText }]
