import { InkApp } from '@/components/ink/ink-app'
import { AuthProvider } from '@/components/ink/auth-context'

export default function Page() {
  return (
    <AuthProvider>
      <InkApp />
    </AuthProvider>
  )
}
