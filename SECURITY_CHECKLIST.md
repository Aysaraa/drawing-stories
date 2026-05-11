# Security Checklist

Manual security checklist to run before every production deployment.

## Authentication & Session

- [ ] `NEXTAUTH_SECRET` is at least 32 characters and stored only in env vars
- [ ] Session cookies are `HttpOnly`, `Secure` (production), `SameSite=Lax`
- [ ] Password hashing uses Argon2id (verify `lib/crypto/hashing.ts`)
- [ ] Failed login attempts are tracked; lockout triggers at threshold
- [ ] Email verification is required before accessing parent features
- [ ] Session is destroyed immediately on sign-out
- [ ] Admin routes protected by `requireAdmin()` at layout level
- [ ] CSRF double-submit cookie validated on all POST/PATCH/DELETE endpoints

## Input Validation

- [ ] All API route request bodies validated with Zod before use
- [ ] File uploads: MIME type validated by content inspection (not just extension)
- [ ] File uploads: size limited at middleware + sharp processing level
- [ ] File uploads: content hash checked to prevent duplicate uploads
- [ ] Path traversal: all storage paths resolved and validated against STORAGE_ROOT
- [ ] No `dangerouslySetInnerHTML` in any component (run grep to verify)
- [ ] No raw SQL queries (only Drizzle parameterized queries)
- [ ] No SSRF: no user-supplied URLs fetched without validation

## Cryptography

- [ ] `ENCRYPTION_KEY` is 32 bytes (64 hex chars), stored only in env vars
- [ ] Child PII encrypted with AES-256-GCM before DB storage
- [ ] `BACKUP_KEY` is set and backups are encrypted before storage
- [ ] No secrets hardcoded anywhere in source — run `git grep -i "sk-ant\|re_\|password\s*="`

## Security Headers

Verify all headers are present in production responses:

```bash
curl -I https://your-domain.com | grep -E "(Content-Security|Strict-Transport|X-Frame|X-Content|Referrer|Permissions)"
```

- [ ] `Content-Security-Policy` present and correct
- [ ] `Strict-Transport-Security` with `includeSubDomains; preload`
- [ ] `X-Frame-Options: DENY`
- [ ] `X-Content-Type-Options: nosniff`
- [ ] `Referrer-Policy: strict-origin-when-cross-origin`
- [ ] `Permissions-Policy` restricts camera/microphone/geolocation

## Rate Limiting

- [ ] AI endpoints protected by per-user daily + monthly quota
- [ ] Global daily cost cap enforced before each AI call
- [ ] IP-level rate limiting on auth endpoints (login, register, forgot-password)
- [ ] Rate limit violations logged to `rate_limit_violations` table
- [ ] Review recent violations in `/admin/rate-limits` before deployment

## Data Protection

- [ ] PII is excluded from server logs (pino redaction configured)
- [ ] No user IDs, emails, or child names appear in client-side error messages
- [ ] AI prompts: child name never sent to Anthropic — only age + gender hint
- [ ] AI prompts: forbidden clinical terms not in any prompt template
- [ ] Drawings are served via authenticated routes only (no public URLs)

## Account Lifecycle

- [ ] Soft-delete (7-day grace period) implemented at `/account/delete`
- [ ] `scripts/purge-deleted.ts` cron is scheduled (daily)
- [ ] Purge script tested: run manually with a test account, verify all data gone
- [ ] Audit logs anonymised (not deleted) after purge
- [ ] Admin can cancel pending deletion from `/admin/users`

## Backup & Recovery

- [ ] `scripts/backup.ts` runs daily (add to cron)
- [ ] Encrypted backup (`BACKUP_KEY`) copied to offsite storage after each run
- [ ] Restoration procedure documented and tested monthly
- [ ] Last 30 backups retained; older ones purged via storage lifecycle policy
- [ ] Backup decryption key stored separately from backup files

## Dependency Security

```bash
pnpm audit --audit-level high
```

- [ ] Zero high or critical vulnerabilities
- [ ] Review moderate vulnerabilities for exploitability in this context
- [ ] Dependabot or Renovate configured for automated dependency updates

## Admin Panel

- [ ] Admin panel inaccessible to non-admin users (verified by trying with a parent account)
- [ ] Every state-changing admin action creates an audit log entry
- [ ] Demoting the last admin is blocked
- [ ] System config changes require confirmation input

## Legal & Compliance

- [ ] Privacy Policy reviewed by legal counsel — `[REVIEW WITH COUNSEL]` placeholders removed
- [ ] Terms of Service reviewed by legal counsel
- [ ] Cookie Policy reviewed by legal counsel
- [ ] GDPR/COPPA/applicable regional laws compliance verified by counsel
- [ ] Data Processing Agreement (DPA) signed with Anthropic
- [ ] Cookie consent banner functional (essential cookies only)

## Pre-deployment Commands

```bash
# Type safety
pnpm typecheck

# Lint (zero errors required)
pnpm lint

# Tests (all must pass)
pnpm test

# Dependency audit
pnpm audit --audit-level high

# Forbidden clinical terms (must return zero matches outside prompt forbidden lists)
grep -r "depression\|anxiety\|trauma\|disorder\|diagnosis\|symptom\|abnormal\|pathological" \
  --include="*.ts" --include="*.tsx" \
  --exclude-dir=node_modules \
  --exclude-dir=".next" \
  -l

# Dangerously set inner HTML check
grep -r "dangerouslySetInnerHTML" --include="*.tsx" --exclude-dir=node_modules

# Raw SQL check
grep -r "db\.run\|db\.exec\|raw\s*sql" --include="*.ts" --exclude-dir=node_modules

# Health check
curl https://your-domain.com/api/health
```

## Post-deployment Verification

- [ ] `/api/health` returns `{ "status": "ok" }`
- [ ] Can register, verify email, log in, upload a drawing, view report
- [ ] Admin panel accessible at `/admin` with admin credentials
- [ ] Content Security Policy does not block any page functionality (check browser console)
- [ ] Run OWASP ZAP baseline scan — no high or critical findings