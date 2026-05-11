export const dynamic = 'force-dynamic'

import { db } from '@/lib/db/client'
import { systemConfig } from '@/lib/db/schema'
import { SystemConfigForm } from '@/components/admin/system-config-form'
import { asc } from 'drizzle-orm'

export const metadata = { title: 'System Config' }

export default async function SystemConfigPage() {
  const rows = await db
    .select()
    .from(systemConfig)
    .orderBy(asc(systemConfig.key))

  const maintenanceRow = rows.find((r) => r.key === 'maintenance_mode')
  const maintenanceMode = maintenanceRow?.value === 'true'

  const configRows = rows.map((r) => ({
    key: r.key,
    value: r.value,
    valueType: r.valueType,
    description: r.description,
  }))

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">System Configuration</h1>
      <p className="text-sm text-gray-500">
        All changes are recorded in the audit log. Critical settings (highlighted in red) require
        confirmation.
      </p>
      <SystemConfigForm rows={configRows} maintenanceMode={maintenanceMode} />
    </div>
  )
}