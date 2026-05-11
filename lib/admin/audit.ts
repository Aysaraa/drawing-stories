import 'server-only'
import { db } from '@/lib/db/client'
import { auditLogs } from '@/lib/db/schema'
import { randomUUID } from 'node:crypto'
import { logger } from '@/lib/logger'

export type AuditAction =
  | 'user.quota_updated'
  | 'user.suspended'
  | 'user.reactivated'
  | 'user.role_promoted'
  | 'user.role_demoted'
  | 'user.deletion_initiated'
  | 'user.deletion_cancelled'
  | 'user.email_verification_reset'
  | 'user.password_reset_sent'
  | 'content_review.marked_reviewed'
  | 'content_review.report_hidden'
  | 'content_review.escalated'
  | 'system_config.updated'
  | 'rate_limit.ip_banned'
  | 'rate_limit.ip_unbanned'

export interface AuditParams {
  actorUserId: string
  action: AuditAction
  targetType: string
  targetId: string
  metadata?: Record<string, unknown>
  ip?: string
  userAgent?: string
}

/**
 * Writes a single audit log entry.
 * Non-throwing — logs any DB error without propagating (we never want
 * an audit write to break the primary operation).
 */
export async function writeAuditLog(params: AuditParams): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      id: randomUUID(),
      actorUserId: params.actorUserId,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      metadata: params.metadata ?? null,
      ip: params.ip ?? null,
      userAgent: params.userAgent ?? null,
    })
  } catch (err) {
    logger.error({ err, params }, 'writeAuditLog: failed to write audit entry')
  }
}

/**
 * Extract IP and User-Agent from a Next.js Request object for audit logging.
 */
export function extractRequestMeta(req: Request): { ip: string; userAgent: string } {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    'unknown'
  const userAgent = req.headers.get('user-agent') ?? 'unknown'
  return { ip, userAgent }
}