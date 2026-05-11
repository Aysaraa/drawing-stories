import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      role: 'parent' | 'admin'
      status: 'active' | 'suspended' | 'pending_deletion'
      emailVerified: Date | null
    } & DefaultSession['user']
  }

  interface User {
    role?: 'parent' | 'admin'
    status?: 'active' | 'suspended' | 'pending_deletion'
    emailVerified?: Date | null
  }
}
