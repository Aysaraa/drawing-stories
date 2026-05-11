import 'server-only'
import { db } from '@/lib/db/client'
import { users, usageEvents, analyses, stories, rateLimitViolations, systemConfig } from '@/lib/db/schema'
import { eq, sql, gte, and, count, sum, desc } from 'drizzle-orm'

/** ISO date string for the start of today (UTC midnight). */
export function todayUtc(): string {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  return d.toISOString().slice(0, 19).replace('T', ' ')
}

/** ISO date string for N days ago (UTC midnight). */
export function daysAgoUtc(n: number): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() - n)
  d.setUTCHours(0, 0, 0, 0)
  return d.toISOString().slice(0, 19).replace('T', ' ')
}

/** ISO date string for the start of the current month (UTC). */
export function monthStartUtc(): string {
  const d = new Date()
  d.setUTCDate(1)
  d.setUTCHours(0, 0, 0, 0)
  return d.toISOString().slice(0, 19).replace('T', ' ')
}

// ─── Dashboard stats ──────────────────────────────────────────────────────────

export async function getDashboardStats() {
  const today = todayUtc()
  const monthStart = monthStartUtc()
  const sevenDaysAgo = daysAgoUtc(7)

  const [
    totalActiveUsers,
    newSignupsLast7,
    todayCost,
    monthCost,
    todayAnalyses,
    monthAnalyses,
    todayStories,
    monthStories,
    pendingFlagged,
    suspendedUsers,
    recentViolations,
  ] = await Promise.all([
    db
      .select({ count: count() })
      .from(users)
      .where(eq(users.status, 'active'))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(users)
      .where(gte(users.createdAt, sevenDaysAgo))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ total: sum(usageEvents.costUsd) })
      .from(usageEvents)
      .where(and(gte(usageEvents.createdAt, today), eq(usageEvents.succeeded, true)))
      .then((r) => parseFloat(r[0]?.total ?? '0')),

    db
      .select({ total: sum(usageEvents.costUsd) })
      .from(usageEvents)
      .where(and(gte(usageEvents.createdAt, monthStart), eq(usageEvents.succeeded, true)))
      .then((r) => parseFloat(r[0]?.total ?? '0')),

    db
      .select({ count: count() })
      .from(analyses)
      .where(gte(analyses.createdAt, today))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(analyses)
      .where(gte(analyses.createdAt, monthStart))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(stories)
      .where(gte(stories.createdAt, today))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(stories)
      .where(gte(stories.createdAt, monthStart))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(analyses)
      .where(
        and(
          eq(analyses.flaggedForReview, true),
          eq(analyses.reviewStatus, 'pending'),
        ),
      )
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(users)
      .where(eq(users.status, 'suspended'))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(rateLimitViolations)
      .where(gte(rateLimitViolations.createdAt, today))
      .then((r) => r[0]?.count ?? 0),
  ])

  const dailyCapRow = await db.query.systemConfig.findFirst({
    where: eq(systemConfig.key, 'ai_cost_daily_cap_usd'),
  })
  const monthlyCapRow = await db.query.systemConfig.findFirst({
    where: eq(systemConfig.key, 'ai_cost_monthly_cap_usd'),
  })

  return {
    totalActiveUsers,
    newSignupsLast7,
    todayCostUsd: todayCost,
    monthCostUsd: monthCost,
    dailyCapUsd: parseFloat(dailyCapRow?.value ?? '10'),
    monthlyCapUsd: parseFloat(monthlyCapRow?.value ?? '200'),
    todayAnalyses,
    monthAnalyses,
    todayStories,
    monthStories,
    pendingFlagged,
    suspendedUsers,
    recentViolations,
  }
}

// ─── Users list ───────────────────────────────────────────────────────────────

export async function getAdminUserList(searchEmail?: string) {
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      status: users.status,
      dailyQuota: users.dailyQuota,
      monthlyQuota: users.monthlyQuota,
      createdAt: users.createdAt,
      lastLoginAt: users.lastLoginAt,
      emailVerified: users.emailVerified,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(200)

  const filtered = searchEmail
    ? rows.filter((r) => r.email.toLowerCase().includes(searchEmail.toLowerCase()))
    : rows

  // Attach today's usage count per user
  const today = todayUtc()
  const usageToday = await db
    .select({
      userId: usageEvents.userId,
      usedToday: count(),
    })
    .from(usageEvents)
    .where(and(gte(usageEvents.createdAt, today), eq(usageEvents.succeeded, true)))
    .groupBy(usageEvents.userId)

  const usageMap = Object.fromEntries(usageToday.map((r) => [r.userId, r.usedToday]))

  return filtered.map((u) => ({
    ...u,
    usedToday: usageMap[u.id] ?? 0,
  }))
}

// ─── Flagged content ──────────────────────────────────────────────────────────

export async function getFlaggedAnalyses() {
  return db
    .select({
      id: analyses.id,
      drawingId: analyses.drawingId,
      parentUserId: analyses.parentUserId,
      parentReport: analyses.parentReport,
      reviewStatus: analyses.reviewStatus,
      createdAt: analyses.createdAt,
      parentEmail: users.email,
    })
    .from(analyses)
    .innerJoin(users, eq(analyses.parentUserId, users.id))
    .where(
      and(
        eq(analyses.flaggedForReview, true),
        eq(analyses.reviewStatus, 'pending'),
      ),
    )
    .orderBy(desc(analyses.createdAt))
    .limit(100)
}

// ─── Usage / cost trend ───────────────────────────────────────────────────────

export async function getDailyCostTrend(days = 30) {
  const since = daysAgoUtc(days)
  const rows = await db
    .select({
      day: sql<string>`date(${usageEvents.createdAt})`,
      cost: sum(usageEvents.costUsd),
      calls: count(),
    })
    .from(usageEvents)
    .where(and(gte(usageEvents.createdAt, since), eq(usageEvents.succeeded, true)))
    .groupBy(sql`date(${usageEvents.createdAt})`)
    .orderBy(sql`date(${usageEvents.createdAt})`)

  return rows.map((r) => ({
    day: r.day,
    costUsd: parseFloat(r.cost ?? '0'),
    calls: r.calls,
  }))
}

export async function getTopUsersByUsage(limit = 20) {
  return db
    .select({
      userId: usageEvents.userId,
      email: users.email,
      totalCost: sum(usageEvents.costUsd),
      totalCalls: count(),
    })
    .from(usageEvents)
    .innerJoin(users, eq(usageEvents.userId, users.id))
    .where(eq(usageEvents.succeeded, true))
    .groupBy(usageEvents.userId, users.email)
    .orderBy(desc(sum(usageEvents.costUsd)))
    .limit(limit)
}

// ─── Rate limit violations ────────────────────────────────────────────────────

export async function getRecentViolations(limit = 100) {
  return db
    .select({
      id: rateLimitViolations.id,
      ip: rateLimitViolations.ip,
      endpoint: rateLimitViolations.endpoint,
      userId: rateLimitViolations.userId,
      userEmail: users.email,
      createdAt: rateLimitViolations.createdAt,
    })
    .from(rateLimitViolations)
    .leftJoin(users, eq(rateLimitViolations.userId, users.id))
    .orderBy(desc(rateLimitViolations.createdAt))
    .limit(limit)
}

// ─── Single user detail ───────────────────────────────────────────────────────

export async function getAdminUserDetail(userId: string) {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) })
  if (!user) return null

  const today = todayUtc()
  const monthStart = monthStartUtc()

  const [usedToday, usedMonth, totalAnalyses] = await Promise.all([
    db
      .select({ n: count() })
      .from(usageEvents)
      .where(
        and(
          eq(usageEvents.userId, userId),
          gte(usageEvents.createdAt, today),
          eq(usageEvents.succeeded, true),
        ),
      )
      .then((r) => r[0]?.n ?? 0),

    db
      .select({ n: count() })
      .from(usageEvents)
      .where(
        and(
          eq(usageEvents.userId, userId),
          gte(usageEvents.createdAt, monthStart),
          eq(usageEvents.succeeded, true),
        ),
      )
      .then((r) => r[0]?.n ?? 0),

    db
      .select({ n: count() })
      .from(analyses)
      .where(eq(analyses.parentUserId, userId))
      .then((r) => r[0]?.n ?? 0),
  ])

  return { ...user, usedToday, usedMonth, totalAnalyses }
}