# Game Guide Web (`web/`)

Full-stack Next.js (App Router, TypeScript) companion web app for the **Game Guide** codex library, piloted with **Bravely Default II**.

- **Hosting ($0 Free Tier):** Vercel (Root Directory = `web`) + Neon PostgreSQL
- **Future VPS Portability:** Built with `output: 'standalone'` and `postgres` + Drizzle ORM + Better Auth (zero vendor lock-in)

## Local Setup

1. Copy environment variables:
   ```bash
   cp .env.example .env.local
   ```
2. Add your Neon `DATABASE_URL` and a 32+ char `BETTER_AUTH_SECRET` to `.env.local`.
3. Install dependencies and sync visual assets from `../Bravely Default 2`:
   ```bash
   npm install
   npm run sync:assets
   ```
4. Push the schema and seed all 1,166 Bravely Default II records from `../Bravely Default 2/*Data.json`:
   ```bash
   npm run db:push
   npm run seed:bd2
   ```
   *(Without `DATABASE_URL`, you can still verify ingestion with `npm run seed:bd2 -- --dry-run` and run the app using the automatic JSON fallback.)*
5. Start the dev server:
   ```bash
   npm run dev
   ```

## Deploying to Vercel ($0)
1. Import the repository in Vercel and set **Root Directory** to `web`.
2. Add `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (`https://<your-app>.vercel.app`), `NEXT_PUBLIC_APP_URL`, and optional `GITHUB_CLIENT_ID`/`SECRET` or `GOOGLE_CLIENT_ID`/`SECRET`.
3. Deploy — `npm run build` automatically syncs assets and builds the standalone Next.js app.
