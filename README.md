# Hotel Siddhi Vinayak dashboard

Private dashboard for the hotel: website health, SEO (Search Console), analytics
(GA4), a Google Ads report, hotel rules, and a read-only Stayflexi connection.

It never posts to social media, never runs Meta ads, never changes Google Ads, and
can never change a rate, room or booking in Stayflexi: it only uses Stayflexi's
read-only reports server (`src/lib/stayflexi.ts`).

## Run it

```bash
npm ci
cp .env.example .env   # fill in the values
npm run dev
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## How it works

- Every page needs a login (`src/middleware.ts`). Accounts are rows in the `User` table.
- `vercel.json` runs two daily jobs: `/api/agents/tick` (website, SEO, analytics
  checks) and `/api/google-ads/sync`. Both need `CRON_SECRET`.
- `/api/health` is public and shows only which settings are present, never values.

## Database warning

The Supabase database is shared with other hotel tools. `prisma/schema.prisma`
lists only the tables this app uses, so never run `prisma db push` or
`prisma migrate`: Prisma would try to delete the other tables.
