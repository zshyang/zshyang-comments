# zshyang-comments

Tiny comment backend for zshyang.github.io.

## Stack
- Vercel Serverless Functions (Node 18+)
- Upstash Redis (via Vercel Marketplace)

## Endpoints
- `GET  /api/comments?pageId=<id>` — list non-deleted comments (admin sees all including deleted)
- `POST /api/comments?pageId=<id>` — create, body `{ "text": "..." }`, author auto-assigned by IP
- `DELETE /api/comments/<id>?pageId=<id>` — soft-delete (admin only)
- `POST   /api/comments/<id>?pageId=<id>&action=restore` — restore (admin only)

## Env vars (set in Vercel dashboard)
- `ADMIN_TOKEN` — secret bearer for admin actions
- `IP_HASH_SALT` — salt for hashing IP → philosopher
- `UPSTASH_REDIS_REST_URL` — provided by Upstash integration
- `UPSTASH_REDIS_REST_TOKEN` — provided by Upstash integration

## Auth
Admin requests send header `X-Admin-Token: <ADMIN_TOKEN>`.

## Notes
- Soft delete: `deleted: true` flag. Not returned to public `GET`.
- Rate limit: 20 comments / hour / IP.
- Max comment length: 1000 chars.
