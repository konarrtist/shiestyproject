# Fix Plan — COMPLETE

1. ✅ **ecosystem.config.js** — Changed `shiesty-raiders` entry from `script: 'npm' / args: 'start'` to `script: 'tsx' / args: 'server.ts'`. Switched `exec_mode` from `'cluster'` to `'fork'` and `instances` to `1` so PM2 tracks a single stable process instead of restarting endlessly.
2. ✅ **server.ts** — Converted `import { createViteServer } from "vite"` to dynamic `await import('vite')` inside the dev-only block so production does not require the `vite` module at startup.
3. ✅ **server.ts** — Updated all ArcTracker proxy calls (`arcProxy`, `/api/public-store`) to send `Authorization: Bearer ${key}` instead of `X-User-Key`, matching the ArcTracker API docs.
4. ✅ **server.ts** — Removed duplicate request-logging middleware.
5. ✅ **bot.ts** — Updated MongoDB fallback URI to the provided Atlas cluster string.
