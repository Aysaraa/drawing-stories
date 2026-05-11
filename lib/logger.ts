import pino from 'pino'

/**
 * Structured JSON logger with PII redaction.
 *
 * Redacted fields are replaced with "[Redacted]" in all log output.
 * Never log real values of these fields — structured-log scrapers can
 * index any field, so redaction must happen at the logger level.
 */
export const logger = pino({
  level: process.env.APP_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: [
      'email',
      'password',
      'passwordHash',
      'displayName',
      'displayNameEncrypted',
      'birthYearEncrypted',
      'notesEncrypted',
      '*.email',
      '*.password',
      '*.passwordHash',
      '*.displayName',
      '*.displayNameEncrypted',
      '*.birthYearEncrypted',
      '*.notesEncrypted',
      // HTTP request fields that may carry PII
      'req.headers.authorization',
      'req.headers.cookie',
      'req.remoteAddress',
    ],
    censor: '[Redacted]',
  },
  ...(process.env.APP_ENV !== 'production'
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
      }
    : {}),
})
