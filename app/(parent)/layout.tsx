import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { EmailVerificationBanner } from '@/components/shared/email-verification-banner'

export default async function ParentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  const isEmailVerified = !!session.user.emailVerified

  return (
    <>
      {!isEmailVerified && <EmailVerificationBanner />}
      {children}
    </>
  )
}
