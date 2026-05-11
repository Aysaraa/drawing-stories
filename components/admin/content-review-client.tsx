'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { AlertTriangle, ChevronDown, ChevronUp, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ReviewItem {
  id: string
  drawingId: string
  parentUserId: string
  parentEmail: string
  thumbnailUrl: string | null
  warningCategory: string | null
  warningGuidance: string | null
  createdAt: string
  reviewStatus: string
}

async function submitReview(analysisId: string, action: string, reason?: string) {
  const res = await fetch(`/api/admin/content-review/${analysisId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, reason }),
  })
  const data = await res.json() as { error?: string }
  if (!res.ok) throw new Error(data.error ?? 'Review action failed')
}

function ReviewRow({ item }: { item: ReviewItem }) {
  const [expanded, setExpanded] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const router = useRouter()

  function act(action: string, reason?: string) {
    startTransition(async () => {
      setError(null)
      try {
        await submitReview(item.id, action, reason)
        setDone(true)
        router.refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed')
      }
    })
  }

  if (done) return null

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      {/* Row header */}
      <div className="flex items-start gap-4 p-4">
        {/* Thumbnail */}
        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border border-gray-100">
          {item.thumbnailUrl ? (
            <Image
              src={item.thumbnailUrl}
              alt="Flagged drawing thumbnail"
              fill
              className="object-cover"
              sizes="64px"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gray-100 text-gray-300 text-xs">
              No image
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" aria-hidden="true" />
            <span className="text-sm font-medium text-gray-900 capitalize">
              {item.warningCategory ?? 'Unknown category'}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-gray-400">{item.parentEmail}</p>
          <p className="mt-0.5 text-xs text-gray-400">{item.createdAt.slice(0, 10)}</p>
        </div>

        <button
          onClick={() => setExpanded((v) => !v)}
          className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse details' : 'Expand details'}
        >
          {expanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 space-y-3">
          {item.warningGuidance && (
            <p className="text-sm text-gray-700">
              <strong className="font-medium">AI guidance:</strong> {item.warningGuidance}
            </p>
          )}

          {error && (
            <p className="text-xs text-red-600" role="alert">{error}</p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => act('mark_reviewed')}
            >
              {isPending ? <Loader2 className="mr-1 h-3 w-3 animate-spin" aria-hidden="true" /> : null}
              Mark reviewed (no action)
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-amber-200 text-amber-700 hover:bg-amber-50"
              disabled={isPending}
              onClick={() => act('hide_report', 'Flagged content hidden by admin')}
            >
              Hide report from parent
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => act('escalate')}
            >
              Escalate
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export function ContentReviewClient({ items }: { items: ReviewItem[] }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <ReviewRow key={item.id} item={item} />
      ))}
    </div>
  )
}