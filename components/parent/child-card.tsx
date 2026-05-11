'use client'

import Link from 'next/link'
import { ImageIcon, Upload, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ChildCardProps {
  id: string
  displayName: string
  birthYear: number
  genderHint: 'boy' | 'girl' | 'prefer_not_to_say' | null
  drawingCount?: number
}

function getAge(birthYear: number): number {
  return new Date().getFullYear() - birthYear
}

const THEME: Record<
  string,
  { banner: string; avatar: string; badge: string; ring: string }
> = {
  boy: {
    banner: 'from-blue-400 to-cyan-400',
    avatar: 'bg-blue-100 text-blue-700',
    badge:  'bg-blue-50 text-blue-600 border-blue-100',
    ring:   'ring-blue-300',
  },
  girl: {
    banner: 'from-pink-400 to-rose-400',
    avatar: 'bg-pink-100 text-pink-700',
    badge:  'bg-pink-50 text-pink-600 border-pink-100',
    ring:   'ring-pink-300',
  },
  prefer_not_to_say: {
    banner: 'from-violet-400 to-purple-400',
    avatar: 'bg-violet-100 text-violet-700',
    badge:  'bg-violet-50 text-violet-600 border-violet-100',
    ring:   'ring-violet-300',
  },
}

export function ChildCard({
  id,
  displayName,
  birthYear,
  genderHint,
  drawingCount = 0,
}: ChildCardProps) {
  const age    = getAge(birthYear)
  const key    = genderHint ?? 'prefer_not_to_say'
  // eslint-disable-next-line security/detect-object-injection
  const theme  = THEME[key]
  const initials = displayName.slice(0, 2).toUpperCase()

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5">

      {/* Gradient banner + avatar */}
      <div className={cn('relative bg-gradient-to-br px-5 pt-5 pb-10', theme.banner)}>
        {/* subtle dot pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-10"
          aria-hidden="true"
          style={{
            backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />

        {/* Emoji decoration top-right */}
        <span
          className="absolute right-4 top-3 select-none text-3xl opacity-30 transition-opacity group-hover:opacity-60"
          aria-hidden="true"
        >
          🎨
        </span>
      </div>

      {/* Avatar — overlaps banner */}
      <div className="relative px-5">
        <div
          className={cn(
            'absolute -top-7 flex h-14 w-14 items-center justify-center rounded-2xl text-xl font-extrabold shadow-lg ring-4 ring-white',
            theme.avatar,
          )}
        >
          {initials}
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col px-5 pt-10 pb-5">
        <h3 className="text-lg font-bold text-gray-900 leading-tight">{displayName}</h3>
        <p className="mt-0.5 text-sm text-gray-500">
          {age} years old &middot; Born {birthYear}
        </p>

        {/* Drawing count */}
        <div className={cn(
          'mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
          theme.badge,
        )}>
          <ImageIcon className="h-3 w-3" aria-hidden="true" />
          {drawingCount} {drawingCount === 1 ? 'drawing' : 'drawings'}
        </div>

        {/* Actions */}
        <div className="mt-auto flex gap-2 pt-5">
          <Link
            href={`/child/draw?childId=${id}`}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50"
            aria-label={`Upload drawing for ${displayName}`}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Upload
          </Link>
          <Link
            href={`/parent/children/${id}`}
            className={cn(
              'flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-white transition-all hover:brightness-110',
              `bg-gradient-to-r ${theme.banner}`,
            )}
          >
            View profile
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}