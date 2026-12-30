# Production Deployment Security Checklist

## Before deployment

- Set `NODE_ENV=production`, `JWT_SECRET`, `ENCRYPTION_KEY`, `DATABASE`, `DATABASE_PASSWORD`, and `FRONTEND_URL` in the Render environment.
- Remove `DISABLE_RATE_LIMIT=true` and verify authentication limiters are active.
- Restrict MongoDB Atlas network access to approved application addresses and use a database account limited to the application database.
- Configure Cloudflare R2 with a private bucket and an application-only credential. Do not expose the R2 public URL for confidential documents.
- Add the exact Vercel production origin to `FRONTEND_URL`; do not use wildcard CORS.
- Rotate every credential that was previously stored in a repository, developer machine, or public frontend environment file.
- Confirm TLS is enabled for the frontend, backend, database, email, and object storage.
- Run frontend/backend tests and dependency audits.

## Before accepting traffic

- Verify login/logout behavior in a browser with cross-origin cookies.
- Verify logout removes the JWT cookie.
- Test that two accounts in separate firms cannot read or modify each other's matters, files, invoices, users, or audit logs.
- Verify rejected upload signatures and oversized uploads.
- Verify production errors do not include stack traces or internal database details.
- Confirm backup, restore, incident response, and audit log retention procedures are assigned to a named owner.
