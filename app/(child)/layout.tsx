import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { ParentNav } from '@/components/parent/parent-nav'

export default async function ChildLayout({ children }: { children: React.ReactNode }) {
  await requireAuthOrRedirect()
  return (
    <>
      <ParentNav />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </>
  )
}