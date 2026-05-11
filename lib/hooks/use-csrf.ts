'use client'

import { useEffect, useState } from 'react'

/**
 * Reads the __csrf cookie set by the server and returns its value.
 * Include this as the x-csrf-token header in all mutating fetch requests.
 *
 * The cookie is NOT httpOnly so that client-side JS can read it.
 * See lib/csrf.ts for the server-side implementation.
 */
export function useCsrf(): string {
  const [token, setToken] = useState('')

  useEffect(() => {
    // Reading from document.cookie (an external browser API) and syncing to
    // state is the canonical pattern for this use case — not a cascading-render
    // problem, because the effect runs once on mount with an empty dep array.
    const match = document.cookie
      .split('; ')
      .find((row) => row.startsWith('__csrf='))
    if (match) {
      setToken(match.split('=')[1] ?? '') // eslint-disable-line react-hooks/set-state-in-effect
    }
  }, [])

  return token
}