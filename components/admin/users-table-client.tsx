'use client'

import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { UserDrawer } from '@/components/admin/user-drawer'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

interface UserRow {
  id: string
  email: string
  role: string
  status: string
  dailyQuota: number
  monthlyQuota: number
  createdAt: string
  lastLoginAt: string | null
  usedToday: number
}

interface UserDetail {
  id: string
  email: string
  role: 'parent' | 'admin'
  status: 'active' | 'suspended' | 'pending_deletion'
  dailyQuota: number
  monthlyQuota: number
  analyzeCredits: number
  storyCredits: number
  illustrationCredits: number
  createdAt: string
  lastLoginAt: string | null
  usedToday: number
  usedMonth: number
  totalAnalyses: number
}

interface UsersTableClientProps {
  users: UserRow[]
  drawerUser: UserDetail | null
  isLastAdmin: boolean
}

const STATUS_COLOR: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  suspended: 'bg-red-100 text-red-800',
  pending_deletion: 'bg-amber-100 text-amber-800',
}

export function UsersTableClient({ users, drawerUser, isLastAdmin }: UsersTableClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [search, setSearch] = useState('')

  const filtered = search.trim()
    ? users.filter((u) => u.email.toLowerCase().includes(search.toLowerCase()))
    : users

  function openDrawer(userId: string) {
    router.push(`${pathname}?userId=${userId}`)
  }

  function closeDrawer() {
    router.push(pathname)
  }

  return (
    <div className="relative">
      {/* Search */}
      <div className="relative mb-4 max-w-xs">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" aria-hidden="true" />
        <Input
          className="pl-8 text-sm"
          placeholder="Search by email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search users by email"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="min-w-full text-sm" aria-label="Users table">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Daily quota</th>
              <th className="px-4 py-3">Used today</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Last login</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  No users found.
                </td>
              </tr>
            ) : (
              filtered.map((user) => (
                <tr
                  key={user.id}
                  className="cursor-pointer hover:bg-gray-50 focus-within:bg-gray-50"
                  onClick={() => openDrawer(user.id)}
                  tabIndex={0}
                  role="button"
                  aria-label={`Open detail for ${user.email}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') openDrawer(user.id)
                  }}
                >
                  <td className="px-4 py-3 font-medium text-gray-900">{user.email}</td>
                  <td className="px-4 py-3 capitalize text-gray-600">{user.role}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                        STATUS_COLOR[user.status] ?? 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {user.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-gray-600">{user.dailyQuota}</td>
                  <td className="px-4 py-3 tabular-nums text-gray-600">
                    {user.usedToday} / {user.dailyQuota}
                  </td>
                  <td className="px-4 py-3 text-gray-400">
                    {user.createdAt.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3 text-gray-400">
                    {user.lastLoginAt ? user.lastLoginAt.slice(0, 10) : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-2 text-right text-xs text-gray-400">
        {filtered.length} / {users.length} users
      </p>

      {/* Side drawer */}
      {drawerUser && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/20"
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <UserDrawer user={drawerUser} isLastAdmin={isLastAdmin} onClose={closeDrawer} />
        </>
      )}
    </div>
  )
}