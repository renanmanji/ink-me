'use client'

import { LogOut } from 'lucide-react'
import { useAuth } from './auth-context'; import { ArtistWorks } from './artist-works'

export function ProfileScreen() {
  const { user, profile, signOut } = useAuth()
  return (
    <section className="space-y-4">
      <div><h1 className="text-headline-md font-bold text-on-surface">Perfil</h1><p className="text-body-md text-on-surface-variant">Conta do tatuador e do estúdio.</p></div>
      <div className="space-y-3 rounded-3xl bg-white p-5 text-[#2b1518] shadow-sm">
        <p className="text-title-lg font-bold">{profile?.display_name ?? 'Tatuador'}</p>
        <dl className="space-y-2 text-body-md">
          <div className="flex justify-between gap-4"><dt className="font-semibold">E-mail</dt><dd className="break-all text-right">{user?.email ?? '—'}</dd></div>
          <div className="flex justify-between gap-4"><dt className="font-semibold">Tipo de conta</dt><dd>{profile?.role === 'admin' ? 'Tatuador (admin)' : profile?.role ?? '—'}</dd></div>
          <div className="flex justify-between gap-4"><dt className="font-semibold">Código do estúdio</dt><dd>{profile?.studio_slug ?? '—'}</dd></div>
        </dl>
        <p className="text-body-sm opacity-70">Redes sociais e página editável com imagens ficam para a próxima versão.</p>
        {profile?.role === 'admin' && user ? <ArtistWorks artistId={user.id} editable /> : null}<button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-label-md font-semibold text-on-primary"><LogOut className="h-4 w-4" /> Sair</button>
      </div>
    </section>
  )
}
