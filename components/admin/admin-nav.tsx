'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BarChart2,
  FileWarning,
  Gauge,
  History,
  PencilRuler,
  Settings,
  Shield,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { label: 'Dashboard',      href: '/admin',                icon: Gauge,       exact: true },
  { label: 'Users',          href: '/admin/users',          icon: Users },
  { label: 'Content Review', href: '/admin/content-review', icon: FileWarning },
  { label: 'Usage & Cost',   href: '/admin/usage',          icon: BarChart2 },
  { label: 'System Config',  href: '/admin/system',         icon: Settings },
  { label: 'Audit Logs',     href: '/admin/audit-logs',     icon: History },
  { label: 'Rate Limits',    href: '/admin/rate-limits',    icon: Shield },
]

export function AdminNav() {
  const pathname = usePathname()

  function isActive(item: (typeof NAV_ITEMS)[number]) {
    if (item.exact) return pathname === item.href
    return pathname.startsWith(item.href)
  }

  return (
    <nav className="flex h-full flex-col" aria-label="Admin navigation">
      {/* Header — hidden on mobile (no room), visible on lg */}
      <div className="hidden h-14 items-center border-b border-gray-200 px-4 lg:flex">
        <span className="text-sm font-semibold uppercase tracking-widest text-gray-500">
          Admin
        </span>
      </div>
      {/* Mobile top spacer so icons don't start at the very top */}
      <div className="h-4 lg:hidden" />

      <ul className="flex-1 space-y-0.5 overflow-y-auto p-1.5 lg:p-2" role="list">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item)
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors lg:px-3',
                  active
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                )}
                aria-current={active ? 'page' : undefined}
                title={item.label}
              >
                <item.icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">{item.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>

      {/* Switch to parent panel */}
      <div className="border-t border-gray-200 p-1.5 lg:p-2">
        <Link
          href="/parent"
          className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 lg:px-3"
          title="Parent Panel"
        >
          <PencilRuler className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline">Parent Panel</span>
        </Link>
      </div>
    </nav>
  )
}