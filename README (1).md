# techglovia — free-to-start recruitment website

A responsive corporate website for IT and non-IT recruitment across the United States and Canada. Brand contact details: careers@techglovia.com and 8002266655.

## Important: free version limitations

This version can be hosted on a free static-hosting plan. Until a backend and a working company mailbox are configured, the candidate and employer forms use the visitor’s email app (`mailto:`) to prepare an email. Candidates must manually attach their resume before sending. The website does **not** upload/store resumes or submissions online in this mode. The address `careers@techglovia.com` will receive messages only after you activate an email mailbox or forwarding for it. A domain purchase alone does not create an inbox.

Do not advertise the forms as secure online uploads until a backend, access controls, retention rules and privacy notice are configured and tested. Do not request passport scans, government ID numbers, bank details or other unnecessary sensitive data.

## Publish for free with Cloudflare Pages

1. Create a free GitHub account at https://github.com/ if you do not already have one.
2. Create a new repository and upload the contents of this project (including `package.json`, `index.html`, and `src/`). Do not upload `.env` files or secrets.
3. Create a free Cloudflare account at https://dash.cloudflare.com/ and open **Workers & Pages → Create → Pages → Connect to Git**.
4. Select the GitHub repository. Set **Framework preset** to `Vite`, **Root directory** to `techglovia-site`, **Build command** to `npm run build`, and **Build output directory** to `dist`. Clear any deploy command such as `npx wrangler deploy`; this project is configured for Cloudflare Pages, not a Worker. No environment variables are needed for the free email-draft fallback.
5. Deploy. Cloudflare will provide a `*.pages.dev` preview address. Test all pages and both forms.
6. In Cloudflare Pages, open **Custom domains** and add your exact Wix domain (for example `techglovia.com` and optionally `www.techglovia.com`). Follow the DNS instructions Cloudflare displays.
7. In Wix, open Domains → your domain → DNS records and add only the records Cloudflare tells you to add. Do not guess DNS values. Keep existing MX/TXT records if they are used for email. DNS changes can take time to propagate.

Cloudflare Pages and GitHub have free plans, but plan limits and terms can change. No paid hosting is required for this static site.

## Local preview (optional)

Install Node.js 20 or newer. In the project folder run:

```bash
npm install
npm run dev
```

For a production build run `npm run build`; the generated site is in `dist/`.

## Upgrade later (not required now)

To enable real online candidate registration, private resume uploads, job management and an admin dashboard, connect a backend such as Supabase and configure its database, storage bucket, authentication, row-level security and admin permissions. The included `supabase-schema.sql` is a starting point, not a substitute for a security review. Never expose a Supabase service-role key in frontend code.
