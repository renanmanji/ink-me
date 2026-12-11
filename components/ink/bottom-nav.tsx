import type { Screen } from '@/lib/ink-data'
import { adminNavItems, clientNavItems } from './nav-items'

type Props = {
  screen: Screen
  onNavigate: (screen: Screen) => void
  showRules?: boolean; isAdmin?: boolean
}

export function BottomNav({ screen, onNavigate, isAdmin = false }: Props) {
  const items = isAdmin ? adminNavItems : clientNavItems
  return (
    <nav
      aria-label="Navegação inferior"
      className="pb-safe fixed bottom-0 z-50 w-full bg-surface/85 shadow-[0_-4px_16px_rgba(37,35,33,0.06)] backdrop-blur-xl md:hidden"
    >
      <div className="flex h-20 items-center justify-around px-1">
        {items.map((item) => {
          const active = screen === item.id

          if (item.id === 'criar') {
            return (
              <div key={item.id} className="-mt-5 flex min-h-11 min-w-16 items-center justify-center">
                <button
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-label="Criar nova ideia"
                  aria-current={active ? 'page' : undefined}
                  className={`flex size-14 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-[0_6px_16px_-2px_rgba(37,35,33,0.2)] transition-all hover:scale-105 active:scale-90 ${
                    active ? 'ring-4 ring-primary-fixed' : ''
                  }`}
                >
                  <item.icon className="size-7" aria-hidden="true" />
                </button>
              </div>
            )
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 min-w-16 flex-col items-center justify-center gap-0.5 transition-all active:scale-90 ${
                active ? 'font-bold text-primary' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="relative">
                <item.icon className="size-6" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                {item.badge && (
                  <span className="absolute -right-2 -top-1 rounded-full bg-surface-container-highest px-1 font-mono text-[9px] text-on-surface">
                    {item.badge}
                  </span>
                )}
              </span>
              <span className="font-mono text-label-sm uppercase">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
