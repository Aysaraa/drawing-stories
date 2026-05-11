import 'server-only'
import type { NextAuthConfig } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import { DrizzleAdapter } from '@auth/drizzle-adapter'
import { db } from '@/lib/db/client'
import { users, accounts, sessions, verificationTokens } from '@/lib/db/schema'
import { verifyPassword } from '@/lib/crypto/hashing'
import { loginSchema } from '@/lib/validation/auth'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'
import { eq } from 'drizzle-orm'

export const authConfig: NextAuthConfig = {
  trustHost: true,
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),

  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    updateAge: 24 * 60 * 60,
  },

  // Cookie config intentionally omitted — Auth.js v5 picks the correct
  // defaults from the request URL: on HTTPS it sets `__Secure-authjs.session-token`
  // with `Secure: true`, on HTTP it sets `authjs.session-token` without.
  //
  // We previously overrode `secure: env.APP_ENV === 'production'` here, which
  // caused a subtle production bug: if `APP_ENV` wasn't passed to the runtime
  // container (e.g. Coolify only sets `NODE_ENV`), Auth.js would emit a
  // `__Secure-`-prefixed cookie WITHOUT the Secure flag — which browsers
  // silently reject (per the `__Secure-` cookie-prefix spec), leaving the
  // user trapped in a login → /parent → /login redirect loop.

  pages: {
    signIn: '/login',
    error: '/login',
  },

  providers: [
    Google({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      allowDangerousEmailAccountLinking: false,
    }),

    Credentials({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },

      async authorize(credentials) {
        // Validate shape
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        const { email, password } = parsed.data

        // Look up user
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1)

        if (!user || !user.passwordHash) return null

        // Account lockout check
        if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
          logger.warn({ userId: user.id }, 'Login attempt on locked account')
          // Throw a typed error so the login page can show a specific message
          throw new Error('ACCOUNT_LOCKED')
        }

        // Suspended / pending deletion check
        if (user.status === 'suspended' || user.status === 'pending_deletion') {
          throw new Error('ACCOUNT_SUSPENDED')
        }

        // Verify password
        const valid = await verifyPassword(user.passwordHash, password)

        if (!valid) {
          const newFailCount = user.failedLoginAttempts + 1
          const shouldLock = newFailCount >= 5

          await db
            .update(users)
            .set({
              failedLoginAttempts: newFailCount,
              ...(shouldLock
                ? {
                    lockedUntil: new Date(
                      Date.now() + 60 * 60 * 1000, // 1 hour
                    ).toISOString(),
                  }
                : {}),
              updatedAt: new Date().toISOString(),
            })
            .where(eq(users.id, user.id))

          logger.warn(
            { userId: user.id, attempts: newFailCount },
            shouldLock ? 'Account locked after failed logins' : 'Failed login attempt',
          )

          if (shouldLock) throw new Error('ACCOUNT_LOCKED')
          return null
        }

        // Successful login — reset failure counter
        await db
          .update(users)
          .set({
            failedLoginAttempts: 0,
            lockedUntil: null,
            lastLoginAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })
          .where(eq(users.id, user.id))

        logger.info({ userId: user.id }, 'Successful login')

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          emailVerified: user.emailVerified ?? null,
          role: user.role,
          status: user.status,
        }
      },
    }),
  ],

  callbacks: {
    // Encode role, status, and id into the JWT on first sign-in and on refresh.
    async jwt({ token, user }) {
      if (user) {
        // `user` is only populated on the initial sign-in.
        token.id     = user.id
        token.role   = ((user as { role?: string }).role   ?? 'parent')  as 'parent' | 'admin'
        token.status = ((user as { status?: string }).status ?? 'active') as 'active' | 'suspended' | 'pending_deletion'
      }

      // Re-fetch role/status from DB every 5 minutes so suspensions and
      // role changes take effect quickly, without hammering the DB on every request.
      const REFRESH_INTERVAL_S = 5 * 60
      const now = Math.floor(Date.now() / 1000)
      const lastRefresh = (token._dbRefreshedAt as number | undefined) ?? 0

      if (token.id && now - lastRefresh > REFRESH_INTERVAL_S) {
        const [dbUser] = await db
          .select({ role: users.role, status: users.status, emailVerified: users.emailVerified })
          .from(users)
          .where(eq(users.id, token.id as string))
          .limit(1)

        if (dbUser) {
          token.role          = dbUser.role
          token.status        = dbUser.status
          token.emailVerified = dbUser.emailVerified?.toISOString() ?? null
          token._dbRefreshedAt = now
        }
      }

      return token
    },

    // Expose token fields as session.user properties for use in client and server code.
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id            = token.id            as string
        session.user.role          = token.role   as 'parent' | 'admin'
        session.user.status        = token.status as 'active' | 'suspended' | 'pending_deletion'
        session.user.emailVerified = token.emailVerified
          ? new Date(token.emailVerified as string)
          : null
      }
      return session
    },
  },
}
