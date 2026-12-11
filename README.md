# TechGlovia — free-to-start recruitment website

A responsive corporate website for IT and non-IT recruitment across Canada. Brand contact details: Hr@techglovia.com and +1 9428888079.

## Important: free version limitations

This version can be hosted on a free static-hosting plan. Until a backend and a working company mailbox are configured, the candidate and employer forms use the visitor’s email app (`mailto:`) to prepare an email. Candidates must manually attach their resume before sending. The website does **not** upload/store resumes or submissions online in this mode. The address `Hr@techglovia.com` will receive messages only after you activate an email mailbox or forwarding for it. A domain purchase alone does not create an inbox.

Do not advertise the forms as secure online uploads until a backend, access controls, retention rules and privacy notice are configured and tested. Do not request passport scans, government ID numbers, bank details or other unnecessary sensitive data.

## Deploy on Vercel
1. Push this project to the Git repository connected to your Vercel project.
2. In Vercel, confirm the Root Directory is `techglovia-site` (the folder containing this `package.json`).
3. Use the build command `npm run build` and output directory `dist` (Vercel usually detects Vite automatically).
4. Deploy to production after reviewing the preview deployment.

Keep any existing Vercel environment variables configured for Supabase. Do not expose Supabase service-role keys in frontend code.

## Local preview (optional)

Install Node.js 20 or newer. In the project folder run:

```bash
npm install
npm run dev
```

For a production build run `npm run build`; the generated site is in `dist/`.

## Upgrade later (not required now)

To enable real online candidate registration, private resume uploads, job management and an admin dashboard, connect a backend such as Supabase and configure its database, storage bucket, authentication, row-level security and admin permissions. The included `supabase-schema.sql` is a starting point, not a substitute for a security review. Never expose a Supabase service-role key in frontend code.


## Current published contact details
- Email: Hr@techglovia.com
- Phone: +1 9428888079
- Office: 1200 Bay St. unit 1201, Toronto, ON M5R 2A5, Canada
- Job listings are restricted to Canada. The Senior Java Developer opening is based in Canada; the supplied poster does not specify a more precise work location or employment type.
