'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DrawingGrid } from '@/components/parent/drawing-grid'
import { EditChildModal } from '@/components/parent/edit-child-modal'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useCsrf } from '@/lib/hooks/use-csrf'
import { ArrowLeft, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type GenderHint = 'boy' | 'girl' | 'prefer_not_to_say' | null

interface ChildData {
  id: string
  displayName: string
  birthYear: number
  genderHint: GenderHint
  notes: string | null
}

interface Drawing {
  id: string
  thumbnailUrl: string
  uploadedAt: string
  widthPx: number
  heightPx: number
}

interface ChildDetailClientProps {
  child: ChildData
  drawings: Drawing[]
  pagination: { page: number; totalPages: number; totalDrawings: number }
}

function getAge(birthYear: number) {
  return new Date().getFullYear() - birthYear
}

function toGenderHint(value: string | null | undefined): GenderHint {
  if (value === 'boy' || value === 'girl' || value === 'prefer_not_to_say') return value
  return null
}

const GENDER_LABEL: Record<string, string> = {
  boy: 'Boy',
  girl: 'Girl',
  prefer_not_to_say: 'Prefer not to say',
}

const AVATAR_COLORS: Record<string, string> = {
  boy: 'bg-blue-100 text-blue-700',
  girl: 'bg-pink-100 text-pink-700',
  prefer_not_to_say: 'bg-purple-100 text-purple-700',
}

export function ChildDetailClient({ child: initialChild, drawings, pagination }: ChildDetailClientProps) {
  const csrf = useCsrf()
  const router = useRouter()

  const [child, setChild] = useState<ChildData>(initialChild)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleteError(null)
    setDeleting(true)
    try {
      const res = await fetch(`/api/children/${child.id}`, {
        method: 'DELETE',
        headers: { 'x-csrf-token': csrf },
      })
      const data = await res.json()
      if (!res.ok) {
        setDeleteError(data.error ?? 'Failed to delete. Please try again.')
        return
      }
      router.push('/parent')
      router.refresh()
    } catch {
      setDeleteError('Network error. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  const avatarColorClass =
    AVATAR_COLORS[child.genderHint ?? 'prefer_not_to_say'] ?? 'bg-gray-100 text-gray-700'
  const initials = child.displayName.slice(0, 2).toUpperCase()
  const age = getAge(child.birthYear)

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <Link
        href="/parent"
        className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-ml-2 text-gray-500')}
      >
        <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
        Dashboard
      </Link>

      {/* Profile header card */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {/* Top gradient strip */}
        <div
          className="h-24 w-full sm:h-28"
          style={{
            background: child.genderHint === 'boy'
              ? 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)'
              : child.genderHint === 'girl'
              ? 'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)'
              : 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative px-6 pb-6 sm:px-8">
          {/* Avatar */}
          <div className={cn(
            'absolute -top-10 flex h-20 w-20 items-center justify-center rounded-2xl text-2xl font-bold shadow-md ring-4 ring-white',
            avatarColorClass,
          )}>
            {initials}
          </div>

          {/* Actions — top right */}
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-red-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </Button>
          </div>

          {/* Name + meta */}
          <div className="mt-6">
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{child.displayName}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="rounded-full px-3 py-0.5 text-sm font-medium">
                {age} years old
              </Badge>
              <Badge variant="secondary" className="rounded-full px-3 py-0.5 text-sm font-medium">
                Born {child.birthYear}
              </Badge>
              {child.genderHint && child.genderHint !== 'prefer_not_to_say' && (
                <Badge variant="secondary" className="rounded-full px-3 py-0.5 text-sm font-medium capitalize">
                  {GENDER_LABEL[child.genderHint] ?? child.genderHint}
                </Badge>
              )}
            </div>
            {child.notes && (
              <p className="mt-3 max-w-prose rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
                {child.notes}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Drawings section */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Drawings</h2>
            <p className="text-sm text-gray-400">{pagination.totalDrawings} total</p>
          </div>
          <Link
            href={`/child/draw?childId=${child.id}`}
            className={cn(buttonVariants({ size: 'sm' }), 'rounded-xl')}
          >
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Upload drawing
          </Link>
        </div>

        <DrawingGrid drawings={drawings} childId={child.id} />

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href={`?page=${pagination.page - 1}`}
              aria-disabled={pagination.page <= 1}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'rounded-xl',
                pagination.page <= 1 && 'pointer-events-none opacity-40',
              )}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Previous page</span>
            </Link>
            <span className="text-sm text-gray-500">
              {pagination.page} / {pagination.totalPages}
            </span>
            <Link
              href={`?page=${pagination.page + 1}`}
              aria-disabled={pagination.page >= pagination.totalPages}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'rounded-xl',
                pagination.page >= pagination.totalPages && 'pointer-events-none opacity-40',
              )}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Next page</span>
            </Link>
          </div>
        )}
      </div>

      {/* Edit modal */}
      <EditChildModal
        open={editOpen}
        onOpenChange={setEditOpen}
        child={child}
        onSuccess={(updated) => {
          setChild((prev) => ({
            ...prev,
            ...updated,
            genderHint: toGenderHint(updated.genderHint),
          }))
          router.refresh()
        }}
      />

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete {child.displayName}&apos;s profile?</DialogTitle>
            <DialogDescription>
              This will permanently delete this child profile and all their drawings. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <Alert variant="destructive">
              <AlertDescription>{deleteError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}