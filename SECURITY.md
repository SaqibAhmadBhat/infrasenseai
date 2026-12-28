# Security Policy

## Reporting a Vulnerability

Please report security issues privately rather than opening a public GitHub issue:

- **Preferred:** Open a private advisory at `https://github.com/SaqibAhmadBhat/infrasenseai/security/advisories/new`.
- **Fallback contact:** `saqibahmadbhat885@gmail.com` with subject `[SECURITY] InfraSense AI`.

Include steps to reproduce, affected routes or modules, and impact. We aim to acknowledge reports within 48 hours and coordinate a fix before public disclosure.

## Secret & Telemetry Handling Rules

- No API keys, ThingSpeak write/read keys, database tokens, or admin passwords may be committed to source files, Vite client bundles (`frontend/`), Next.js client components, or `render.yaml` / `docker-compose.yml`.
- Operational API write routes (`POST /api/pothole`, `POST /api/sensor`, `PATCH /api/admin/pothole/[id]`, `DELETE /api/settings/clear-database`, etc.) enforce server-side authentication via `API_KEY` or HttpOnly staff session cookies issued by `POST /api/auth/login`.
- Public interactive evaluation on `/demo` runs completely client-side on deterministic corridor fixtures without writing to operational storage or requiring credentials.
- If a credential was ever exposed in historical commits, rotate/revoke it immediately in the upstream dashboard (Vercel, ThingSpeak, deployment secrets) rather than relying only on source removal.
