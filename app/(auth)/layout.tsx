import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth/permissions'

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  // Already logged in — send to the right dashboard
  if (user) {
    redirect(user.role === 'admin' ? '/admin' : '/parent')
  }

  return <>{children}</>
}