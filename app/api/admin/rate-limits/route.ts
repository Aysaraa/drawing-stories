import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, authErrorToStatus, AuthError } from '@/lib/auth/permissions'
import { withCsrf } from '@/lib/csrf'
import { db } from '@/lib/db/client'
import { systemConfig } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { writeAuditLog, extractRequestMeta } from '@/lib/admin/audit'

/**
 * IP bans are stored in system_config as:
 *   key:   "ip_ban_<ip>"          (dots replaced with underscores for safe key naming)
 *   value: ISO expiry date string
 *   description: ban reason
 */
function ipBanKey(ip: string) {
  return `ip_ban_${ip.replace(/\./g, '_').replace(/:/g, '_')}`
}

export async function POST(req: NextRequest) {
  return withCsrf(req, async () => {
  try {
    const admin = await requireAdmin()

    const body = await req.json() as { action?: string; ip?: string; expiresAt?: string; reason?: string }
    const { action, ip, expiresAt, reason } = body

    if (!action || !ip) {
      return NextResponse.json({ error: 'action and ip are required' }, { status: 400 })
    }

    if (!/^[\d.:a-fA-F]+$/.test(ip)) {
      return NextResponse.json({ error: 'Invalid IP address format' }, { status: 400 })
    }

    const { ip: reqIp, userAgent } = extractRequestMeta(req)
    const key = ipBanKey(ip)

    if (action === 'ban') {
      const expiry = expiresAt ?? 'permanent'
      await db
        .insert(systemConfig)
        .values({
          key,
          value: expiry,
          valueType: 'string',
          description: reason ?? 'Admin IP ban',
          updatedBy: admin.id!,
        })
        .onConflictDoUpdate({
          target: systemConfig.key,
          set: { value: expiry, description: reason ?? 'Admin IP ban', updatedBy: admin.id! },
        })

      await writeAuditLog({
        actorUserId: admin.id!,
        action: 'rate_limit.ip_banned',
        targetType: 'ip',
        targetId: ip,
        metadata: { expiresAt: expiry, reason },
        ip: reqIp,
        userAgent,
      })
      return NextResponse.json({ ok: true })
    }

    if (action === 'unban') {
      await db.delete(systemConfig).where(eq(systemConfig.key, key))
      await writeAuditLog({
        actorUserId: admin.id!,
        action: 'rate_limit.ip_unbanned',
        targetType: 'ip',
        targetId: ip,
        metadata: { reason },
        ip: reqIp,
        userAgent,
      })
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: authErrorToStatus(err) })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  })
}