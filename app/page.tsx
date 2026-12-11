import { AppShell } from '@/components/ink/app-shell';
import { AuthProvider } from '@/components/ink/auth-context';

// v21: nao importar o InkApp inteiro aqui. A AppShell mostra o login
// com o carregamento leve e so baixa o app completo (next/dynamic,
// ssr: false) depois que ha usuario logado.
export default function Page() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
