'use client';

import dynamic from 'next/dynamic';
import { AuthScreen } from './auth-screen';
import { useAuth } from './auth-context';

// v21: casca leve da primeira tela. So o login (AuthScreen) e o
// AuthProvider vao no carregamento inicial; o InkApp inteiro
// (todas as telas) so e baixado depois que ha usuario logado.
// Isso alivia o WebView do iOS, que derrubava a pagina inicial.
function Carregando() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-ink-bg text-ink-cream">
      <div className="text-center">
        <p className="font-serif text-3xl tracking-tight">INK ME</p>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.25em] text-ink-cream/60">
          Carregando...
        </p>
      </div>
    </div>
  );
}

const InkApp = dynamic(
  () => import('./ink-app').then((mod) => mod.InkApp),
  { ssr: false, loading: () => <Carregando /> },
);

export function AppShell() {
  const { user, loading } = useAuth();

  if (loading && !user) {
    return <Carregando />;
  }

  if (!user) {
    return <AuthScreen />;
  }

  return <InkApp />;
}
