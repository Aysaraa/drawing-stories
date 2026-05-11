'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useCsrf } from '@/lib/hooks/use-csrf'

interface ChildData {
  id: string
  displayName: string
  birthYear: number
  genderHint: string | null
  notes: string | null
}

interface EditChildModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  child: ChildData
  onSuccess: (updated: Partial<ChildData>) => void
}

const currentYear = new Date().getFullYear()
const MIN_BIRTH_YEAR = currentYear - 10
const MAX_BIRTH_YEAR = currentYear - 3

export function EditChildModal({ open, onOpenChange, child, onSuccess }: EditChildModalProps) {
  const csrf = useCsrf()

  const [displayName, setDisplayName] = useState(child.displayName)
  const [birthYear, setBirthYear] = useState(String(child.birthYear))
  const [genderHint, setGenderHint] = useState(child.genderHint ?? 'prefer_not_to_say')
  const [notes, setNotes] = useState(child.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Resetting controlled form inputs when the `child` prop changes is a
    // legitimate synchronization with an external data source — the parent
    // passes new child data when the user opens the modal for a different child.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDisplayName(child.displayName)
    setBirthYear(String(child.birthYear))
    setGenderHint(child.genderHint ?? 'prefer_not_to_say')
    setNotes(child.notes ?? '')
    setErrors({})
    setServerError(null)
  }, [child])

  function validate(): boolean {
    const newErrors: Record<string, string> = {}
    if (!displayName.trim()) newErrors.displayName = 'Name is required'
    if (displayName.length > 100) newErrors.displayName = 'Name must be at most 100 characters'
    const year = parseInt(birthYear, 10)
    if (!birthYear || isNaN(year)) {
      newErrors.birthYear = 'Birth year is required'
    } else if (year < MIN_BIRTH_YEAR || year > MAX_BIRTH_YEAR) {
      newErrors.birthYear = `Birth year must be between ${MIN_BIRTH_YEAR} and ${MAX_BIRTH_YEAR}`
    }
    if (notes.length > 500) newErrors.notes = 'Notes must be at most 500 characters'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setServerError(null)
    if (!validate()) return

    setLoading(true)
    try {
      const res = await fetch(`/api/children/${child.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          displayName: displayName.trim(),
          birthYear: parseInt(birthYear, 10),
          genderHint: genderHint || 'prefer_not_to_say',
          notes: notes.trim() || null,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setServerError(data.error ?? 'Something went wrong. Please try again.')
        return
      }

      onSuccess({
        displayName: displayName.trim(),
        birthYear: parseInt(birthYear, 10),
        genderHint: genderHint || null,
        notes: notes.trim() || null,
      })
      onOpenChange(false)
    } catch {
      setServerError('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit child profile</DialogTitle>
          <DialogDescription>
            Changes are saved and encrypted immediately.
          </DialogDescription>
        </DialogHeader>

        {serverError && (
          <Alert variant="destructive">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="edit-child-name">Name or nickname</Label>
            <Input
              id="edit-child-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={100}
              aria-invalid={!!errors.displayName}
            />
            {errors.displayName && (
              <p className="text-sm text-red-600" role="alert">{errors.displayName}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="edit-birth-year">Birth year</Label>
            <Input
              id="edit-birth-year"
              type="number"
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
              min={MIN_BIRTH_YEAR}
              max={MAX_BIRTH_YEAR}
              aria-invalid={!!errors.birthYear}
            />
            {errors.birthYear && (
              <p className="text-sm text-red-600" role="alert">{errors.birthYear}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="edit-gender-hint">Gender (optional)</Label>
            <Select
              value={genderHint || undefined}
              onValueChange={(v) => setGenderHint(v ?? 'prefer_not_to_say')}
            >
              <SelectTrigger id="edit-gender-hint" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                <SelectItem value="boy">Boy</SelectItem>
                <SelectItem value="girl">Girl</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="edit-notes">Notes for the AI (optional)</Label>
            <Textarea
              id="edit-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              maxLength={500}
            />
            <p className="text-xs text-gray-500">{notes.length}/500 characters</p>
            {errors.notes && (
              <p className="text-sm text-red-600" role="alert">{errors.notes}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}