'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface ConfigRow {
  key: string
  value: string
  valueType: string
  description: string
}

const CRITICAL_KEYS = new Set([
  'ai_cost_daily_cap_usd',
  'ai_cost_monthly_cap_usd',
  'prompt_version_active_analysis',
  'prompt_version_active_story',
])

const CONFIRM_PHRASE = 'CHANGE-CAP'

function ConfigField({ row }: { row: ConfigRow }) {
  const router = useRouter()
  const [value, setValue] = useState(row.value)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [confirmInput, setConfirmInput] = useState('')
  const [awaitingConfirm, setAwaitingConfirm] = useState(false)

  const isCritical = CRITICAL_KEYS.has(row.key)

  function handleSaveIntent() {
    if (isCritical) {
      setAwaitingConfirm(true)
    } else {
      doSave()
    }
  }

  function doSave() {
    startTransition(async () => {
      setError(null)
      setSaved(false)
      setAwaitingConfirm(false)
      setConfirmInput('')
      try {
        const res = await fetch('/api/admin/system', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key: row.key, value }),
        })
        const data = await res.json() as { error?: string }
        if (!res.ok) throw new Error(data.error ?? 'Save failed')
        setSaved(true)
        router.refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong')
      }
    })
  }

  return (
    <div className={`rounded-xl border p-4 ${isCritical ? 'border-red-200 bg-red-50/30' : 'border-gray-200 bg-white'}`}>
      <div className="mb-2 flex items-center gap-2">
        {isCritical && (
          <AlertTriangle className="h-3.5 w-3.5 text-red-500 flex-shrink-0" aria-hidden="true" />
        )}
        <Label htmlFor={`cfg-${row.key}`} className={`font-mono text-xs font-semibold ${isCritical ? 'text-red-800' : 'text-gray-700'}`}>
          {row.key}
        </Label>
      </div>
      <p className="mb-2 text-xs text-gray-500">{row.description}</p>

      <div className="flex gap-2">
        <Input
          id={`cfg-${row.key}`}
          value={value}
          onChange={(e) => { setValue(e.target.value); setSaved(false) }}
          className="h-8 font-mono text-sm"
        />
        <Button
          size="sm"
          variant={isCritical ? 'destructive' : 'outline'}
          disabled={isPending || value === row.value}
          onClick={handleSaveIntent}
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </Button>
      </div>

      {awaitingConfirm && (
        <div className="mt-3 space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
          <p className="text-xs font-medium text-red-800">
            This is a critical setting. Type <code className="rounded bg-red-100 px-1">{CONFIRM_PHRASE}</code> to confirm.
          </p>
          <div className="flex gap-2">
            <Input
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
              className="h-7 text-xs"
              placeholder={CONFIRM_PHRASE}
              aria-label="Confirmation phrase"
            />
            <Button
              size="sm"
              variant="destructive"
              disabled={confirmInput !== CONFIRM_PHRASE || isPending}
              onClick={doSave}
              className="text-xs"
            >
              Confirm
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => { setAwaitingConfirm(false); setConfirmInput('') }}
              className="text-xs"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
      {saved && <p className="mt-1 text-xs text-green-600" role="status">Saved.</p>}
    </div>
  )
}

interface SystemConfigFormProps {
  rows: ConfigRow[]
  maintenanceMode: boolean
}

export function SystemConfigForm({ rows, maintenanceMode }: SystemConfigFormProps) {
  const router = useRouter()
  const [togglingMaintenance, setTogglingMaintenance] = useState(false)
  const [maintenanceError, setMaintenanceError] = useState<string | null>(null)

  async function toggleMaintenance() {
    setTogglingMaintenance(true)
    setMaintenanceError(null)
    try {
      const res = await fetch('/api/admin/system', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'maintenance_mode',
          value: maintenanceMode ? 'false' : 'true',
        }),
      })
      const data = await res.json() as { error?: string }
      if (!res.ok) throw new Error(data.error ?? 'Failed')
      router.refresh()
    } catch (e) {
      setMaintenanceError(e instanceof Error ? e.message : 'Failed')
    } finally {
      setTogglingMaintenance(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Maintenance mode toggle */}
      <div className={`flex items-center justify-between rounded-xl border p-4 ${maintenanceMode ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'}`}>
        <div>
          <p className="text-sm font-semibold text-gray-900">Maintenance Mode</p>
          <p className="text-xs text-gray-500">
            When on, all non-admin requests return a maintenance page.
          </p>
          {maintenanceError && (
            <p className="mt-1 text-xs text-red-600" role="alert">{maintenanceError}</p>
          )}
        </div>
        <Button
          variant={maintenanceMode ? 'destructive' : 'outline'}
          size="sm"
          disabled={togglingMaintenance}
          onClick={toggleMaintenance}
          aria-pressed={maintenanceMode}
        >
          {togglingMaintenance ? (
            <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : null}
          {maintenanceMode ? 'Turn off' : 'Turn on'}
        </Button>
      </div>

      {/* Config rows */}
      {rows.map((row) => (
        <ConfigField key={row.key} row={row} />
      ))}
    </div>
  )
}