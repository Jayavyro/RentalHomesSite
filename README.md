This is the Marietta Mews website and admin dashboard.

## What you need to provide

Put these in `.env.local` on your computer (copy `.env.example`) and in your host's environment settings for the live site. Never commit real values.

| Setting | Required | Where to get it |
|---|---|---|
| `DATABASE_URL` | Yes | [supabase.com](https://supabase.com): create a free project, click **Connect**, copy the **Transaction pooler** string (port 6543) and put your database password in it. |
| `ADMIN_EMAIL` | Yes | The email you will sign in to the dashboard with. |
| `ADMIN_PASSWORD` | Yes | A strong password that you choose. |
| `ADMIN_SESSION_SECRET` | Yes | A random string of 32 characters or more: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `NEXT_PUBLIC_GTM_ID` | No | [tagmanager.google.com](https://tagmanager.google.com): your container ID (starts with `GTM-`). Add your GA4 tag inside that container. Rebuild the site after changing it. |

Then create the tables once:

```bash
npx supabase login
npx supabase link --project-ref ufbsjnemeaqvagufftma
npx supabase db push --dry-run
npx supabase db push
```

## Enquiries and data

The home and contact forms submit to `/api/leads`. Enquiries are saved in Supabase and listed at `/dashboard` (sign in at `/login`), which refreshes every 10 seconds. Enquiries are not emailed to anyone.

- **Enquiries** are kept permanently.
- **Visitor summaries** (page views and tour rooms, at most 40 steps) are deleted after 30 days without a visit, to fit the free plan.
- **Traffic and click reports** are in Google Analytics, set up through Google Tag Manager. The app sends `site_click` and `tour_room` events with `label` and `cottage`. It uses cookies, so check whether your visitors need a consent notice.
- **Backups:** Supabase's free plan has none. Export the `leads` table regularly (Table Editor, Export to CSV), or upgrade to Pro. A free project also pauses after a week without use.

To change the database, run `npx supabase migration new <name>`, write the SQL in the new file under `supabase/migrations`, make the matching change in `src/db/schema.ts`, then run `npx supabase db push`.

To test, build and then run `node scripts/integration-check.cjs` with `DATABASE_URL` pointing to a test database. It writes a test enquiry.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
