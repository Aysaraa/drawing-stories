import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth/permissions'
import { AdminNav } from '@/components/admin/admin-nav'

export const metadata = {
  title: { template: '%s — Admin', default: 'Admin Panel' },
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Enforce admin access for every page in this layout group.
  // requireAdmin throws AuthError on failure — we redirect instead of showing 403.
  try {
    await requireAdmin()
  } catch (err) {
    // Re-throw Next.js redirect/notFound errors — they must not be swallowed.
    if (
      err instanceof Error &&
      (err.message === 'NEXT_REDIRECT' || err.message === 'NEXT_NOT_FOUND' ||
       ('digest' in err && typeof (err as {digest:unknown}).digest === 'string' &&
        ((err as {digest:string}).digest.startsWith('NEXT_REDIRECT') ||
         (err as {digest:string}).digest.startsWith('NEXT_NOT_FOUND'))))
    ) {
      throw err
    }
    redirect('/login?callbackUrl=/admin')
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar — icon-only on mobile, full on lg+ */}
      <aside className="flex w-14 flex-shrink-0 flex-col border-r border-gray-200 bg-white lg:w-52">
        <AdminNav />
      </aside>

      <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
    </div>
  )
}