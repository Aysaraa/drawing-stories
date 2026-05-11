import { env } from '@/lib/env'

export function verificationEmailTemplate(params: {
  name: string
  verifyUrl: string
}) {
  const { name, verifyUrl } = params
  const appUrl = env.APP_URL

  return {
    subject: 'Verify your email address',
    html: `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:sans-serif;background:#f9fafb;margin:0;padding:32px 16px">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="color:#111827;font-size:24px;margin:0 0 8px">Welcome to Drawing Stories!</h1>
    <p style="color:#6b7280;font-size:16px;margin:0 0 24px">Hi ${escapeHtml(name)}, please verify your email address to get started.</p>
    <a href="${verifyUrl}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:16px">Verify Email Address</a>
    <p style="color:#9ca3af;font-size:14px;margin:24px 0 0">This link expires in 24 hours. If you did not create an account, you can safely ignore this email.</p>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0">
    <p style="color:#9ca3af;font-size:12px;margin:0">Drawing Stories &mdash; <a href="${appUrl}" style="color:#6b7280">${appUrl}</a></p>
  </div>
</body>
</html>`,
    text: `Welcome to Drawing Stories!

Hi ${name}, please verify your email address to get started.

Verify your email: ${verifyUrl}

This link expires in 24 hours. If you did not create an account, you can safely ignore this email.

Drawing Stories — ${appUrl}`,
  }
}

export function passwordResetEmailTemplate(params: {
  name: string
  resetUrl: string
}) {
  const { name, resetUrl } = params
  const appUrl = env.APP_URL

  return {
    subject: 'Reset your password',
    html: `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:sans-serif;background:#f9fafb;margin:0;padding:32px 16px">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="color:#111827;font-size:24px;margin:0 0 8px">Reset your password</h1>
    <p style="color:#6b7280;font-size:16px;margin:0 0 24px">Hi ${escapeHtml(name)}, we received a request to reset your password.</p>
    <a href="${resetUrl}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:16px">Reset Password</a>
    <p style="color:#9ca3af;font-size:14px;margin:24px 0 0">This link expires in 1 hour. If you did not request a password reset, you can safely ignore this email. Your password will not change.</p>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0">
    <p style="color:#9ca3af;font-size:12px;margin:0">Drawing Stories &mdash; <a href="${appUrl}" style="color:#6b7280">${appUrl}</a></p>
  </div>
</body>
</html>`,
    text: `Reset your password

Hi ${name}, we received a request to reset your password.

Reset your password: ${resetUrl}

This link expires in 1 hour. If you did not request a password reset, you can safely ignore this email.

Drawing Stories — ${appUrl}`,
  }
}

export function accountSuspendedEmailTemplate(params: {
  name: string
  reason?: string
}) {
  const { name, reason } = params
  const appUrl = env.APP_URL

  return {
    subject: 'Your account has been suspended',
    html: `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:sans-serif;background:#f9fafb;margin:0;padding:32px 16px">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="color:#111827;font-size:24px;margin:0 0 8px">Account suspended</h1>
    <p style="color:#6b7280;font-size:16px;margin:0 0 16px">Hi ${escapeHtml(name)}, your account has been temporarily suspended.</p>
    ${reason ? `<p style="color:#6b7280;font-size:16px;margin:0 0 16px">Reason: ${escapeHtml(reason)}</p>` : ''}
    <p style="color:#6b7280;font-size:16px;margin:0 0 24px">If you believe this is a mistake, please contact our support team.</p>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0">
    <p style="color:#9ca3af;font-size:12px;margin:0">Drawing Stories &mdash; <a href="${appUrl}" style="color:#6b7280">${appUrl}</a></p>
  </div>
</body>
</html>`,
    text: `Account suspended

Hi ${name}, your account has been temporarily suspended.
${reason ? `\nReason: ${reason}\n` : ''}
If you believe this is a mistake, please contact our support team.

Drawing Stories — ${appUrl}`,
  }
}

export function accountDeletionEmailTemplate(params: {
  name: string
  cancelUrl: string
  deletionDate: string
}) {
  const { name, cancelUrl, deletionDate } = params
  const appUrl = env.APP_URL

  return {
    subject: 'Your account is scheduled for deletion',
    html: `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="font-family:sans-serif;background:#f9fafb;margin:0;padding:32px 16px">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;border:1px solid #e5e7eb">
    <h1 style="color:#111827;font-size:24px;margin:0 0 8px">Account deletion scheduled</h1>
    <p style="color:#6b7280;font-size:16px;margin:0 0 16px">Hi ${escapeHtml(name)}, we received a request to delete your account.</p>
    <p style="color:#6b7280;font-size:16px;margin:0 0 24px">Your account and all associated data (children's profiles, drawings, analyses, and stories) will be permanently deleted on <strong>${escapeHtml(deletionDate)}</strong>.</p>
    <a href="${cancelUrl}" style="display:inline-block;background:#dc2626;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:16px">Cancel Deletion</a>
    <p style="color:#9ca3af;font-size:14px;margin:24px 0 0">If you did not request this, please log in immediately and cancel the deletion, or contact support.</p>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0">
    <p style="color:#9ca3af;font-size:12px;margin:0">Drawing Stories &mdash; <a href="${appUrl}" style="color:#6b7280">${appUrl}</a></p>
  </div>
</body>
</html>`,
    text: `Account deletion scheduled

Hi ${name}, we received a request to delete your account.

Your account and all associated data will be permanently deleted on ${deletionDate}.

Cancel deletion: ${cancelUrl}

If you did not request this, please log in immediately and cancel the deletion, or contact support.

Drawing Stories — ${appUrl}`,
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
