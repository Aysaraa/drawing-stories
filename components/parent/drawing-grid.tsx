'use client'

import Link from 'next/link'
import Image from 'next/image'
import { formatDistanceToNow } from '@/lib/utils'
import { ImageIcon } from 'lucide-react'

interface Drawing {
  id: string
  thumbnailUrl: string
  uploadedAt: string
  widthPx: number
  heightPx: number
}

interface DrawingGridProps {
  drawings: Drawing[]
  childId: string
}

export function DrawingGrid({ drawings, childId }: DrawingGridProps) {
  if (drawings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 py-16 text-center">
        <ImageIcon className="mb-3 h-10 w-10 text-gray-300" aria-hidden="true" />
        <p className="text-sm font-medium text-gray-500">No drawings yet</p>
        <p className="mt-1 text-sm text-gray-400">
          Upload the first drawing for this child to get started.
        </p>
      </div>
    )
  }

  return (
    <div
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
      role="list"
      aria-label="Drawings"
    >
      {drawings.map((drawing) => (
        <Link
          key={drawing.id}
          href={`/parent/children/${childId}/drawings/${drawing.id}`}
          className="group relative block overflow-hidden rounded-lg border border-gray-200 bg-gray-50 transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
          role="listitem"
          aria-label={`Drawing from ${formatDistanceToNow(drawing.uploadedAt)}`}
        >
          <div className="aspect-square w-full">
            <Image
              src={drawing.thumbnailUrl}
              alt={`Drawing uploaded ${formatDistanceToNow(drawing.uploadedAt)}`}
              width={400}
              height={400}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
              unoptimized
            />
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 py-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <p className="text-xs text-white">
              {formatDistanceToNow(drawing.uploadedAt)}
            </p>
          </div>
        </Link>
      ))}
    </div>
  )
}