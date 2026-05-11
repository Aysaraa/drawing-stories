import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Returns a human-readable relative time string for a given ISO timestamp.
 * e.g. "3 days ago", "just now", "2 hours ago"
 */
export function formatDistanceToNow(isoString: string): string {
  const date = new Date(isoString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)

  if (diffSec < 60) return 'just now'
  if (diffSec < 3600) {
    const m = Math.floor(diffSec / 60)
    return `${m} ${m === 1 ? 'minute' : 'minutes'} ago`
  }
  if (diffSec < 86400) {
    const h = Math.floor(diffSec / 3600)
    return `${h} ${h === 1 ? 'hour' : 'hours'} ago`
  }
  const d = Math.floor(diffSec / 86400)
  if (d < 30) return `${d} ${d === 1 ? 'day' : 'days'} ago`
  const mo = Math.floor(d / 30)
  if (mo < 12) return `${mo} ${mo === 1 ? 'month' : 'months'} ago`
  const y = Math.floor(mo / 12)
  return `${y} ${y === 1 ? 'year' : 'years'} ago`
}
