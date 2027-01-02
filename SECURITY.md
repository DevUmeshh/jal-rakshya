# Security Policy

## Reporting a Vulnerability
If you discover a security issue in Jal-Rakshya, please do **not** open a public issue with exploit details. Contact the repository maintainer privately via GitHub Security Advisories on `DevUmeshh/jal-rakshya`.

Include:
- Steps to reproduce or affected endpoint/component
- Expected vs actual behaviour
- Impact assessment

## Security Posture
- **Secrets management:** All credentials (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CORS_ORIGIN`) are read from environment variables and never stored in source control.
- **Authentication & RBAC:** When PostgreSQL is connected, passwords are hashed with `bcryptjs`, sessions use `httpOnly` JWT cookies, auth endpoints are rate-limited (`20` requests / `15` minutes), and officer/admin routes enforce role checks and CSRF validation.
- **Read-only fallback:** Without database environment variables configured, auth and write endpoints explicitly return `503 DATABASE_REQUIRED` and CSV upload stays disabled (`uploadEnabled: false`).
- **Headers & CORS:** `helmet` sets Content Security Policy and security headers; CORS enforces explicit allow-listed origins.
- **Input & CSV validation:** Every API payload and uploaded CSV row is validated against `shared/thresholds.ts` bounds (rejecting impossible values such as water level `-999`). CSV uploads enforce a `5 MB` file-size limit, transactional processing, filename sanitization, and `AuditLog` entries.
- **CSV export safety:** Exported spreadsheet cells escape formula-injection prefixes.
- **Error handling:** In production (`NODE_ENV=production`), `5xx` responses return generic error messages and a correlation `X-Request-Id` without leaking stack traces.
- **CI hygiene:** GitHub Actions runs with `permissions: contents: read`.
