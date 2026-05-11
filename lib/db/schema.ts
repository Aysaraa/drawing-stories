import { sql } from 'drizzle-orm'
import {
  text,
  integer,
  sqliteTable,
  index,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

// timestamp helper — stores as integer (Unix ms) but TypeScript sees a Date
// The { mode: 'timestamp_ms' } option makes Drizzle coerce to/from Date automatically.

// ─── Users ───────────────────────────────────────────────────────────────────

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull().unique(),
    // @auth/drizzle-adapter requires `emailVerified` as a Date column.
    // We store as integer (Unix ms) so Drizzle maps it to/from Date automatically.
    emailVerified: integer('email_verified_at', { mode: 'timestamp_ms' }),
    // Required by @auth/drizzle-adapter
    image: text('image'),
    passwordHash: text('password_hash'),
    role: text('role', { enum: ['parent', 'admin'] })
      .notNull()
      .default('parent'),
    // Named 'name' so @auth/drizzle-adapter resolves it automatically.
    // DB column stays display_name.
    name: text('display_name'),
    dailyQuota: integer('daily_quota').notNull().default(20),
    monthlyQuota: integer('monthly_quota').notNull().default(200),
    analyzeCredits: integer('analyze_credits').notNull().default(0),
    storyCredits: integer('story_credits').notNull().default(0),
    illustrationCredits: integer('illustration_credits').notNull().default(0),
    status: text('status', {
      enum: ['active', 'suspended', 'pending_deletion'],
    })
      .notNull()
      .default('active'),
    pendingDeletionAt: text('pending_deletion_at'),
    lastLoginAt: text('last_login_at'),
    failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
    lockedUntil: text('locked_until'),
    // Phase 9 — audio preferences
    preferredVoiceName: text('preferred_voice_name'),
    preferredRate: text('preferred_rate').notNull().default('0.85'),
    preferredPitch: text('preferred_pitch').notNull().default('1.1'),
    preferredLanguage: text('preferred_language').notNull().default('en-US'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex('users_email_idx').on(table.email)],
)

// ─── Auth.js tables ───────────────────────────────────────────────────────────

export const sessions = sqliteTable('sessions', {
  sessionToken: text('session_token').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  // Must be a timestamp column for @auth/drizzle-adapter compatibility
  expires: integer('expires', { mode: 'timestamp_ms' }).notNull(),
})

export const accounts = sqliteTable('accounts', {
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  provider: text('provider').notNull(),
  providerAccountId: text('provider_account_id').notNull(),
  refresh_token: text('refresh_token'),
  access_token: text('access_token'),
  expires_at: integer('expires_at'),
  token_type: text('token_type'),
  scope: text('scope'),
  id_token: text('id_token'),
  session_state: text('session_state'),
})

export const verificationTokens = sqliteTable('verification_tokens', {
  identifier: text('identifier').notNull(),
  token: text('token').notNull(),
  // Must be timestamp for @auth/drizzle-adapter compatibility
  expires: integer('expires', { mode: 'timestamp_ms' }).notNull(),
})

// ─── Children ─────────────────────────────────────────────────────────────────

export const children = sqliteTable(
  'children',
  {
    id: text('id').primaryKey(),
    parentUserId: text('parent_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    // Application-level encrypted fields — stored as base64(iv + authTag + ciphertext)
    displayNameEncrypted: text('display_name_encrypted').notNull(),
    birthYearEncrypted: text('birth_year_encrypted').notNull(),
    genderHint: text('gender_hint', {
      enum: ['boy', 'girl', 'prefer_not_to_say'],
    }),
    notesEncrypted: text('notes_encrypted'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [index('children_parent_user_id_idx').on(table.parentUserId)],
)

// ─── Drawings ─────────────────────────────────────────────────────────────────

export const drawings = sqliteTable(
  'drawings',
  {
    id: text('id').primaryKey(),
    childId: text('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    parentUserId: text('parent_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    storagePath: text('storage_path').notNull(),
    thumbnailPath: text('thumbnail_path').notNull(),
    fileSizeBytes: integer('file_size_bytes').notNull(),
    widthPx: integer('width_px').notNull(),
    heightPx: integer('height_px').notNull(),
    contentHash: text('content_hash').notNull(),
    animatedImagePath: text('animated_image_path'),
    animatedStyle: text('animated_style'),
    animatedPathStorybook: text('animated_path_storybook'),
    animatedPathCartoon: text('animated_path_cartoon'),
    animatedPathAnime: text('animated_path_anime'),
    uploadedAt: text('uploaded_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index('drawings_child_id_idx').on(table.childId),
    index('drawings_parent_user_id_idx').on(table.parentUserId),
  ],
)

// ─── Analyses ─────────────────────────────────────────────────────────────────

export const analyses = sqliteTable(
  'analyses',
  {
    id: text('id').primaryKey(),
    drawingId: text('drawing_id')
      .notNull()
      .references(() => drawings.id, { onDelete: 'cascade' }),
    parentUserId: text('parent_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    promptVersion: text('prompt_version').notNull(),
    modelUsed: text('model_used').notNull(),
    rawFeatures: text('raw_features', { mode: 'json' }),
    parentReport: text('parent_report', { mode: 'json' }),
    tokensIn: integer('tokens_in').notNull().default(0),
    tokensOut: integer('tokens_out').notNull().default(0),
    costUsd: text('cost_usd').notNull().default('0'),
    flaggedForReview: integer('flagged_for_review', { mode: 'boolean' })
      .notNull()
      .default(false),
    reviewStatus: text('review_status', {
      enum: ['not_required', 'pending', 'approved', 'rejected'],
    })
      .notNull()
      .default('not_required'),
    reviewedBy: text('reviewed_by').references(() => users.id),
    reviewedAt: text('reviewed_at'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index('analyses_drawing_id_idx').on(table.drawingId),
    index('analyses_parent_user_id_idx').on(table.parentUserId),
  ],
)

// ─── Stories ──────────────────────────────────────────────────────────────────

export const stories = sqliteTable(
  'stories',
  {
    id: text('id').primaryKey(),
    drawingId: text('drawing_id')
      .notNull()
      .references(() => drawings.id, { onDelete: 'cascade' }),
    parentUserId: text('parent_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    storyText: text('story_text').notNull(),
    characterImagePath: text('character_image_path'),
    audioPath: text('audio_path'),
    // Phase 9 additions
    genre: text('genre'),
    lengthPreset: text('length_preset'),
    regenerationOf: text('regeneration_of'),
    parentRating: integer('parent_rating'),
    childLikedIt: integer('child_liked_it', { mode: 'boolean' }),
    promptVersion: text('prompt_version'),
    modelUsed: text('model_used'),
    tokensIn: integer('tokens_in').notNull().default(0),
    tokensOut: integer('tokens_out').notNull().default(0),
    costUsd: text('cost_usd').notNull().default('0'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index('stories_drawing_id_idx').on(table.drawingId),
    index('stories_parent_user_id_idx').on(table.parentUserId),
    index('stories_genre_idx').on(table.genre),
  ],
)

// ─── Usage Events ─────────────────────────────────────────────────────────────

export const usageEvents = sqliteTable(
  'usage_events',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventType: text('event_type', {
      enum: ['analysis', 'story', 'regenerate'],
    }).notNull(),
    costUsd: text('cost_usd').notNull().default('0'),
    tokensIn: integer('tokens_in').notNull().default(0),
    tokensOut: integer('tokens_out').notNull().default(0),
    succeeded: integer('succeeded', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index('usage_events_user_id_idx').on(table.userId),
    index('usage_events_created_at_idx').on(table.createdAt),
    // Composite index critical for daily quota queries
    index('usage_events_user_id_created_at_idx').on(
      table.userId,
      table.createdAt,
    ),
  ],
)

// ─── Rate Limit Violations ────────────────────────────────────────────────────

export const rateLimitViolations = sqliteTable('rate_limit_violations', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  ip: text('ip').notNull(),
  endpoint: text('endpoint').notNull(),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
})

// ─── Audit Logs ───────────────────────────────────────────────────────────────

export const auditLogs = sqliteTable('audit_logs', {
  id: text('id').primaryKey(),
  actorUserId: text('actor_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  metadata: text('metadata', { mode: 'json' }),
  ip: text('ip'),
  userAgent: text('user_agent'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
})

// ─── Credit Grants ────────────────────────────────────────────────────────────

export const creditGrants = sqliteTable(
  'credit_grants',
  {
    id: text('id').primaryKey(),
    grantedTo: text('granted_to')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    grantedBy: text('granted_by')
      .notNull()
      .references(() => users.id),
    service: text('service', {
      enum: ['analyze', 'story', 'illustration'],
    }).notNull(),
    amount: integer('amount').notNull(),
    note: text('note'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index('credit_grants_granted_to_idx').on(table.grantedTo),
    index('credit_grants_granted_by_idx').on(table.grantedBy),
  ],
)

// ─── Animated Illustrations ───────────────────────────────────────────────────

export const animatedIllustrations = sqliteTable(
  'animated_illustrations',
  {
    id: text('id').primaryKey(),
    drawingId: text('drawing_id')
      .notNull()
      .references(() => drawings.id, { onDelete: 'cascade' }),
    parentUserId: text('parent_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    style: text('style', { enum: ['storybook', 'cartoon', 'anime'] }).notNull(),
    storagePath: text('storage_path').notNull(),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index('anim_illust_drawing_idx').on(table.drawingId),
  ],
)

// ─── System Config ────────────────────────────────────────────────────────────

export const systemConfig = sqliteTable('system_config', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  valueType: text('value_type', {
    enum: ['string', 'int', 'bool', 'json'],
  }).notNull(),
  description: text('description').notNull(),
  updatedBy: text('updated_by').references(() => users.id),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`(datetime('now'))`),
})
