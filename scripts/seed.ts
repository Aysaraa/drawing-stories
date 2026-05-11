/**
 * Database seed script — creates the initial admin user and system config.
 *
 * Usage:
 *   pnpm db:seed
 *
 * The ADMIN_EMAIL and ADMIN_PASSWORD env vars control the initial admin
 * credentials. If not set, falls back to defaults suitable for local dev only.
 * NEVER use the default credentials in production.
 */

import { db } from '@/lib/db/client'
import { systemConfig, users } from '@/lib/db/schema'
import crypto from 'node:crypto'

// Inline a minimal argon2id hash so we don't need a complex setup here.
// The full hashing utility is in lib/crypto/hashing.ts (Phase 2).
async function hashPassword(password: string): Promise<string> {
  const argon2 = await import('argon2')
  return argon2.hash(password, { type: argon2.argon2id })
}

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@localhost.dev'
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe!LocalDev1'

  if (
    !process.env.SEED_ADMIN_EMAIL ||
    !process.env.SEED_ADMIN_PASSWORD
  ) {
    console.warn(
      '⚠️  SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set — using dev defaults. ' +
        'Do NOT use these credentials in production.',
    )
  }

  // Create admin user
  const id = crypto.randomUUID()
  const passwordHash = await hashPassword(adminPassword)

  await db
    .insert(users)
    .values({
      id,
      email: adminEmail.toLowerCase(),
      passwordHash,
      role: 'admin',
      name: 'Admin',
      emailVerified: new Date(),
      dailyQuota: 9999,
      monthlyQuota: 99999,
      status: 'active',
    })
    .onConflictDoNothing()

  console.log(`✅ Admin user created: ${adminEmail}`)

  // Seed system config
  const configs: Array<typeof systemConfig.$inferInsert> = [
    {
      key: 'default_daily_quota',
      value: '20',
      valueType: 'int',
      description: 'Default daily analysis quota per parent user',
      updatedBy: id,
    },
    {
      key: 'default_monthly_quota',
      value: '200',
      valueType: 'int',
      description: 'Default monthly analysis quota per parent user',
      updatedBy: id,
    },
    {
      key: 'daily_global_cost_cap_usd',
      value: '50',
      valueType: 'string',
      description: 'Maximum total AI spend per day (USD). Exceeding halts all AI calls.',
      updatedBy: id,
    },
    {
      key: 'monthly_global_cost_cap_usd',
      value: '500',
      valueType: 'string',
      description: 'Maximum total AI spend per month (USD).',
      updatedBy: id,
    },
    {
      key: 'analysis_enabled',
      value: 'true',
      valueType: 'bool',
      description: 'Master switch for the drawing analysis feature',
      updatedBy: id,
    },
    {
      key: 'story_enabled',
      value: 'true',
      valueType: 'bool',
      description: 'Master switch for the story generation feature',
      updatedBy: id,
    },
    {
      key: 'prompt_version_active_analysis',
      value: 'analysis-v1',
      valueType: 'string',
      description: 'Active prompt version key for analysis (matches lib/ai/prompts/)',
      updatedBy: id,
    },
    {
      key: 'prompt_version_active_story',
      value: 'story-v1',
      valueType: 'string',
      description: 'Active prompt version key for story generation',
      updatedBy: id,
    },
    {
      key: 'maintenance_mode',
      value: 'false',
      valueType: 'bool',
      description: 'When true, all non-admin requests receive a maintenance page',
      updatedBy: id,
    },
    {
      key: 'signup_enabled',
      value: 'true',
      valueType: 'bool',
      description: 'When false, new user registrations are blocked',
      updatedBy: id,
    },
  ]

  for (const config of configs) {
    await db.insert(systemConfig).values(config).onConflictDoNothing()
  }

  console.log(`✅ System config seeded (${configs.length} entries)`)
  console.log('\n🎉 Seed complete.')
}

main().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
