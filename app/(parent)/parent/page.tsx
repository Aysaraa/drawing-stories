export const dynamic = 'force-dynamic'

import { db } from '@/lib/db/client'
import { children, drawings } from '@/lib/db/schema'
import { decrypt } from '@/lib/crypto/encryption'
import { requireAuthOrRedirect } from '@/lib/auth/permissions'
import { ParentNav } from '@/components/parent/parent-nav'
import { ParentDashboardClient } from '@/components/parent/parent-dashboard-client'
import { count, eq } from 'drizzle-orm'

export const metadata = {
  title: 'Dashboard — Drawing Stories',
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export default async function ParentDashboardPage() {
  const user = await requireAuthOrRedirect('/parent')

  const rows = await db
    .select({
      id: children.id,
      displayNameEncrypted: children.displayNameEncrypted,
      birthYearEncrypted: children.birthYearEncrypted,
      genderHint: children.genderHint,
      drawingCount: count(drawings.id),
    })
    .from(children)
    .leftJoin(drawings, eq(drawings.childId, children.id))
    .where(eq(children.parentUserId, user.id!))
    .groupBy(children.id)
    .orderBy(children.createdAt)

  const childList = rows.map((row) => ({
    id: row.id,
    displayName: decrypt(row.displayNameEncrypted),
    birthYear: parseInt(decrypt(row.birthYearEncrypted), 10),
    genderHint: row.genderHint,
    drawingCount: row.drawingCount,
  }))

  const totalDrawings = childList.reduce((s, c) => s + c.drawingCount, 0)
  const firstName = user.name?.split(' ')[0] ?? null

  return (
    <>
      <ParentNav />

      {/* Hero banner */}
      <div
        className="relative overflow-hidden"
        style={{
          background:
            'linear-gradient(135deg, #fef3c7 0%, #fce7f3 40%, #ede9fe 100%)',
        }}
      >
        {/* Decorative blobs */}
        <div
          className="pointer-events-none absolute -top-10 -right-10 h-64 w-64 rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(#f9a8d4, transparent)' }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-8 h-48 w-48 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(#a5b4fc, transparent)' }}
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-amber-700">
                {getGreeting()}{firstName ? `, ${firstName}` : ''} 👋
              </p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
                Your children&apos;s<br className="hidden sm:block" /> creative world
              </h1>
              <p className="mt-2 text-gray-500">
                {childList.length === 0
                  ? 'Add your first child to get started.'
                  : `${childList.length} ${childList.length === 1 ? 'child' : 'children'} · ${totalDrawings} ${totalDrawings === 1 ? 'drawing' : 'drawings'} uploaded`}
              </p>
            </div>

            {/* Quick-stat pills */}
            {childList.length > 0 && (
              <div className="flex gap-3">
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/80 bg-white/70 px-6 py-4 shadow-sm backdrop-blur-sm">
                  <span className="text-3xl font-extrabold text-gray-900">{childList.length}</span>
                  <span className="text-xs font-medium text-gray-500">
                    {childList.length === 1 ? 'Child' : 'Children'}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/80 bg-white/70 px-6 py-4 shadow-sm backdrop-blur-sm">
                  <span className="text-3xl font-extrabold text-gray-900">{totalDrawings}</span>
                  <span className="text-xs font-medium text-gray-500">
                    {totalDrawings === 1 ? 'Drawing' : 'Drawings'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <ParentDashboardClient initialChildren={childList} />
      </main>
    </>
  )
}