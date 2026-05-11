import 'server-only'
import { Resend } from 'resend'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'

const resend = new Resend(env.RESEND_API_KEY)

export interface SendEmailOptions {
  to: string
  subject: string
  html: string
  text: string
}

/**
 * Send a transactional email via Resend.
 * Logs errors but does not throw — failed emails should not crash user flows.
 * The caller is responsible for deciding if failure is critical.
 */
export async function sendEmail(
  options: SendEmailOptions,
): Promise<{ success: boolean; error?: string }> {
  try {
    const result = await resend.emails.send({
      from: env.RESEND_FROM_EMAIL,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    })

    if (result.error) {
      logger.error({ service: 'resend', error: result.error }, 'Email send failed')
      return { success: false, error: result.error.message }
    }

    logger.info({ service: 'resend', id: result.data?.id }, 'Email sent')
    return { success: true }
  } catch (err) {
    logger.error({ service: 'resend', err }, 'Email send threw an exception')
    return { success: false, error: 'Unexpected error sending email' }
  }
}
