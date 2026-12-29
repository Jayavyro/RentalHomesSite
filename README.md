This is the Marietta Mews website and admin dashboard.

## Enquiries and admin login

The home and contact forms submit to `/api/leads`. Successful submissions are saved to the analytics data file and appear in the dashboard's **Form Attribution** tab. Visit `/login` to sign in.

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` as server environment variables. Copy `.env.example` to `.env.local` for local development and replace the sample values. Keep `.env.local` private. The login page never shows or pre-fills the password.

The data file defaults to `data/analytics.json`. Set `ANALYTICS_DB_PATH` to an absolute path on a persistent writable volume in deployment. A read-only or ephemeral deployment cannot safely retain enquiries in this file store; the form returns an error when a write fails. For a multi-instance deployment, use a shared database backend before accepting production enquiries.

The checked-in `data/analytics.json` includes demo analytics records. New installations with no data file start empty unless `SEED_DEMO_ANALYTICS=true` is set.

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
