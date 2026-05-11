import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import security from 'eslint-plugin-security'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Security plugin — catches common Node.js security issues
  {
    plugins: {
      security,
    },
    rules: {
      ...security.configs.recommended.rules,
      // Enforce no-any and no-ts-ignore in TypeScript files
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      // Prevent accidental use of dangerouslySetInnerHTML
      'react/no-danger': 'error',
      // Catch missing server-only imports in sensitive modules
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['process'],
              importNamePattern: 'env',
              message:
                'Use lib/env.ts to access environment variables, not process.env directly.',
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'lib/db/migrations/**',
    'node_modules/**',
  ]),
])

export default eslintConfig
