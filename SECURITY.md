# CaseMaster Security

## Security architecture

- Authentication is JWT-backed and delivered as an HttpOnly cookie. Browser code must not store or read the JWT.
- The JWT is scoped to a user and the server derives tenant context from `currentUser.firmId`; request `firmId` values are not trusted.
- Protected APIs use server-side authentication and role guards. Frontend route restrictions are not authorization controls.
- HTTP security headers are supplied by Helmet, CORS is allowlisted, request bodies and pagination are bounded, and authentication routes are rate limited.
- Confidential files are tenant-keyed in Cloudflare R2, and download URLs are generated through short-lived presigned URLs after tenant ownership checks.
- Sensitive field encryption uses `ENCRYPTION_KEY`; field values remain unavailable if the key is lost or changed.

## Reporting vulnerabilities

Do not open a public issue for a suspected vulnerability. Report the issue privately to the application's platform administrator and include steps to reproduce, affected endpoints, and suggested impact. Rotate credentials and preserve audit evidence for confirmed incidents.

## Secrets

Production secrets must be supplied through the hosting provider, never in source or public frontend variables. `JWT_SECRET`, `ENCRYPTION_KEY`, database credentials, email credentials, R2 credentials, and payment credentials must be unique and rotatable.
