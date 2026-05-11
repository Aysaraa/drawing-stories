'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ChildCard } from '@/components/parent/child-card'
import { AddChildModal } from '@/components/parent/add-child-modal'
import { Sparkles, UserPlus } from 'lucide-react'

interface Child {
  id: string
  displayName: string
  birthYear: number
  genderHint: 'boy' | 'girl' | 'prefer_not_to_say' | null
  drawingCount: number
}

interface ParentDashboardClientProps {
  initialChildren: Child[]
}

export function ParentDashboardClient({ initialChildren }: ParentDashboardClientProps) {
  const [children, setChildren] = useState<Child[]>(initialChildren)
  const [modalOpen, setModalOpen] = useState(false)

  function handleChildAdded(child: { id: string; displayName: string; birthYear: number }) {
    setChildren((prev) => [
      ...prev,
      { ...child, genderHint: null, drawingCount: 0 },
    ])
  }

  return (
    <div>
      {/* Row: section title + add button */}
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-700">
          {children.length > 0
            ? `${children.length} ${children.length === 1 ? 'child profile' : 'child profiles'}`
            : 'Child profiles'}
        </h2>
        <Button onClick={() => setModalOpen(true)} size="sm" className="rounded-xl gap-1.5">
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Add child
        </Button>
      </div>

      {children.length === 0 ? (
        /* ── Empty state ── */
        <div
          className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-gray-200 px-6 py-24 text-center"
          style={{ background: 'linear-gradient(135deg,#fafaf8 0%,#f0fdf4 100%)' }}
        >
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-white shadow-md">
            <Sparkles className="h-9 w-9 text-amber-400" aria-hidden="true" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">
            Every story starts with a drawing
          </h3>
          <p className="mt-2 max-w-sm text-sm text-gray-500">
            Add a child profile and start uploading their artwork. We&apos;ll turn every drawing into a personalized story.
          </p>
          <Button
            className="mt-8 rounded-xl px-6"
            onClick={() => setModalOpen(true)}
          >
            <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add your first child
          </Button>
        </div>
      ) : (
        /* ── Card grid ── */
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {children.map((child) => (
            <ChildCard key={child.id} {...child} />
          ))}

          {/* "Add another" ghost card */}
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/60 text-gray-400 transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
            aria-label="Add another child"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-sm font-medium">Add another child</span>
          </button>
        </div>
      )}

      <AddChildModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSuccess={handleChildAdded}
      />
    </div>
  )
}