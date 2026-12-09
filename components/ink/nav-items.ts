import { BookOpen, Calculator, Mail, PenTool, ReceiptText, WandSparkles, type LucideIcon } from 'lucide-react'
import type { Screen } from '@/lib/ink-data'

export const navItems: { id: Screen; label: string; icon: LucideIcon; badge?: string }[] = [
  { id: 'inicio', label: 'Início', icon: BookOpen },
  { id: 'projetos', label: 'Projetos', icon: PenTool, badge: '3' },
  { id: 'criar', label: 'Criar', icon: WandSparkles },
  { id: 'valores', label: 'Valores', icon: Calculator },
  { id: 'orcar', label: 'Orçar', icon: Mail },
  { id: 'regras', label: 'Regras', icon: ReceiptText },
]
