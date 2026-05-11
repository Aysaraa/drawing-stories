'use client'

import { useState } from 'react'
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

interface AddChildModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (child: { id: string; displayName: string; birthYear: number }) => void
}

const currentYear = new Date().getFullYear()
const MIN_BIRTH_YEAR = currentYear - 10
const MAX_BIRTH_YEAR = currentYear - 3

export function AddChildModal({ open, onOpenChange, onSuccess }: AddChildModalProps) {
  const csrf = useCsrf()

  const [displayName, setDisplayName] = useState('')
  const [birthYear, setBirthYear] = useState('')
  const [genderHint, setGenderHint] = useState<string>('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function resetForm() {
    setDisplayName('')
    setBirthYear('')
    setGenderHint('')
    setNotes('')
    setErrors({})
    setServerError(null)
  }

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
      const res = await fetch('/api/children', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          displayName: displayName.trim(),
          birthYear: parseInt(birthYear, 10),
          genderHint: genderHint || null,
          notes: notes.trim() || null,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setServerError(data.error ?? 'Something went wrong. Please try again.')
        return
      }

      onSuccess(data)
      onOpenChange(false)
      resetForm()
    } catch {
      setServerError('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleOpenChange(next: boolean) {
    if (!next) resetForm()
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a child profile</DialogTitle>
          <DialogDescription>
            Your child&apos;s information is encrypted and stored privately.
          </DialogDescription>
        </DialogHeader>

        {serverError && (
          <Alert variant="destructive">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="child-name">Child&apos;s first name or nickname</Label>
            <Input
              id="child-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Alex"
              maxLength={100}
              aria-invalid={!!errors.displayName}
              aria-describedby={errors.displayName ? 'child-name-error' : undefined}
            />
            {errors.displayName && (
              <p id="child-name-error" className="text-sm text-red-600" role="alert">
                {errors.displayName}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="birth-year">Birth year</Label>
            <Input
              id="birth-year"
              type="number"
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
              placeholder={`e.g. ${currentYear - 5}`}
              min={MIN_BIRTH_YEAR}
              max={MAX_BIRTH_YEAR}
              aria-invalid={!!errors.birthYear}
              aria-describedby={errors.birthYear ? 'birth-year-error' : undefined}
            />
            <p className="text-xs text-gray-500">
              We only store the year — no month or day — for privacy.
            </p>
            {errors.birthYear && (
              <p id="birth-year-error" className="text-sm text-red-600" role="alert">
                {errors.birthYear}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="gender-hint">Gender (optional)</Label>
            <Select
              value={genderHint || undefined}
              onValueChange={(v) => setGenderHint(v ?? '')}
            >
              <SelectTrigger id="gender-hint" className="w-full">
                <SelectValue placeholder="Prefer not to say" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                <SelectItem value="boy">Boy</SelectItem>
                <SelectItem value="girl">Girl</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-gray-500">
              Used only to improve the quality of story generation.
            </p>
          </div>

          <div className="space-y-1">
            <Label htmlFor="notes">Notes for the AI (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. loves dinosaurs, just started school..."
              rows={3}
              maxLength={500}
              aria-invalid={!!errors.notes}
              aria-describedby={errors.notes ? 'notes-error' : undefined}
            />
            <p className="text-xs text-gray-500">{notes.length}/500 characters</p>
            {errors.notes && (
              <p id="notes-error" className="text-sm text-red-600" role="alert">
                {errors.notes}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving…' : 'Add child'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}