import { Feather, LogOut } from 'lucide-react'
import { type Screen, screenTitles } from '@/lib/ink-data'
import type { User } from '@supabase/supabase-js'
import { adminNavItems, clientNavItems } from './nav-items'

type Props = {
  screen: Screen
  onNavigate: (screen: Screen) => void
  user: User
  onSignOut: () => void
  showRules?: boolean; isAdmin?: boolean
}

export function AppHeader({ screen, onNavigate, user, onSignOut, isAdmin = false }: Props) {
  const items = isAdmin ? adminNavItems : clientNavItems
  return (
    <header className="pt-safe fixed top-0 z-50 w-full bg-surface/80 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
        <button
          type="button"
          onClick={() => onNavigate('inicio')}
          className="flex items-center gap-2 text-left"
          aria-label="INK ME — voltar ao início"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-container text-on-primary shadow-sm">
            <Feather className="size-4" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="flex items-center gap-1">
              <span className="font-mono text-label-lg font-bold uppercase tracking-wider text-on-surface">INK ME</span>
              <span className="inline-block size-1.5 animate-pulse rounded-full bg-primary-container" />
            </span>
            <span className="font-mono text-label-sm uppercase text-outline">{'STUDIO // ONLINE'}</span>
          </span>
        </button>

        <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
          {items.map((item) => {
            const active = screen === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 font-mono text-label-md uppercase transition-colors ${
                  item.id === 'criar'
                    ? 'bg-primary-container text-on-primary shadow-sm hover:bg-primary'
                    : active
                      ? 'bg-surface-container-high font-bold text-primary'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
                {item.badge && (
                  <span className="rounded-full bg-surface-container-highest px-1.5 text-[9px] text-on-surface">{item.badge}</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden max-w-32 truncate font-serif text-headline-sm font-semibold text-on-surface min-[400px]:inline md:hidden">
            {screenTitles[screen]}
          </span>
          <div className="group relative flex items-center">
            <span
              className="flex size-8 items-center justify-center rounded-full bg-inverse-surface font-serif text-sm font-semibold uppercase text-inverse-on-surface"
              title={user.email ?? 'Conta'}
            >
              {(user.email?.[0] ?? 'I').toUpperCase()}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sair da conta"
              title="Sair"
              className="ml-1 flex size-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
