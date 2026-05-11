export const dynamic = 'force-dynamic'

import { getAdminUserList, getAdminUserDetail } from '@/lib/admin/queries'
import { db } from '@/lib/db/client'
import { users } from '@/lib/db/schema'
import { eq, count } from 'drizzle-orm'
import { UsersTableClient } from '@/components/admin/users-table-client'

export const metadata = { title: 'Users' }

type PageProps = { searchParams: Promise<{ search?: string; userId?: string }> }

export default async function AdminUsersPage({ searchParams }: PageProps) {
  const { search, userId } = await searchParams

  const userList = await getAdminUserList(search)

  // Load drawer data if userId is in query string
  const drawerUser = userId ? await getAdminUserDetail(userId) : null

  // Check if the selected user is the last admin (for demote protection)
  let isLastAdmin = false
  if (drawerUser?.role === 'admin') {
    const adminCount = await db
      .select({ n: count() })
      .from(users)
      .where(eq(users.role, 'admin'))
      .then((r) => r[0]?.n ?? 0)
    isLastAdmin = adminCount <= 1
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Users</h1>
      <UsersTableClient
        users={userList}
        drawerUser={
          drawerUser
            ? {
                id: drawerUser.id,
                email: drawerUser.email,
                role: drawerUser.role as 'parent' | 'admin',
                status: drawerUser.status as 'active' | 'suspended' | 'pending_deletion',
                dailyQuota: drawerUser.dailyQuota,
                monthlyQuota: drawerUser.monthlyQuota,
                analyzeCredits: drawerUser.analyzeCredits,
                storyCredits: drawerUser.storyCredits,
                illustrationCredits: drawerUser.illustrationCredits,
                createdAt: drawerUser.createdAt,
                lastLoginAt: drawerUser.lastLoginAt ?? null,
                usedToday: drawerUser.usedToday,
                usedMonth: drawerUser.usedMonth,
                totalAnalyses: drawerUser.totalAnalyses,
              }
            : null
        }
        isLastAdmin={isLastAdmin}
      />
    </div>
  )
}