# TechGlovia — global recruitment website

TechGlovia connects employers and candidates through IT and non-IT recruitment across Canada and the United States.

## Stack
- React 18 + Vite
- Supabase Postgres, Row Level Security and private Storage
- Supabase Edge Functions for privileged administrator management
- Vercel hosting and Git-based preview deployments

## Local development
Install Node.js 20 or newer, then run:

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Cloudflare Workers configuration
The repository includes `wrangler.jsonc` for the `techglovia-website` Worker. Vite builds the site into `dist`, which Wrangler serves as Workers Static Assets. The `previews` block is required by the configured Cloudflare preview build command.

## Vercel configuration
The Vercel project is connected to this repository. Set the project root to the directory containing this `package.json`, use `npm run build`, and publish `dist`.

Required browser-safe environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (publishable/anon key only)

Never place a Supabase service-role key in frontend code or Vercel variables prefixed with `VITE_`. The deployed `manage-admin-users` Edge Function uses the Supabase server-side service role environment variable internally.

## Main features
- Responsive branded public website and recruitment service information
- Job listings loaded from Supabase with text, category and market filters, plus locally saved roles
- Public candidate application form; candidates submit their details and resume without creating an account or password
- Candidate resumes stored in a private bucket for administrator review
- Employer hiring enquiry form
- Admin portal at `/admin` for job management, candidate review, employer enquiries, device sessions, security activity and administrator invitations/revocation
- Search metadata, Organization/EmploymentAgency structured data, sitemap and robots directives
- Browser history navigation, accessible form controls and page-specific metadata

## Supabase setup
- `supabase-schema.sql` is the current bootstrap schema for a **new** Supabase project. Review it before use.
- For an existing project, do not rerun the bootstrap file blindly. Inspect the live schema and migration history first, then apply a reviewed migration.
- Candidate submissions intentionally use `user_id IS NULL`; the resume bucket remains private and anonymous uploads are restricted to `candidate-resumes/submissions/`.

## Supabase security
- Keep Row Level Security enabled on all application tables.
- Anonymous candidate submissions may insert only candidate rows with `user_id IS NULL`.
- Anonymous resume uploads are restricted to the `candidate-resumes/submissions/` path.
- Resume files remain in the private `candidate-resumes` bucket. Do not add anonymous read access or make the bucket public.
- Administrator accounts use `app_metadata.role = 'admin'`; never trust user-editable `user_metadata` for authorization.
- The `manage-admin-users` Edge Function checks the caller's administrator role and active device-session record before listing, inviting or revoking administrators.
- The Admin Portal tracks device sessions and audit events. Review RLS policies and storage policies before changing them.
- Do not upload unnecessary sensitive identity or financial information.

## Candidate application flow
Candidates open **Submit Your Resume**, provide their contact and experience details, select a PDF, DOC or DOCX resume (maximum 5 MB), provide consent, and submit. No candidate account, password, email verification or candidate portal is required. The recruitment team reviews submissions through the administrator workflow.

## Deployment workflow
Changes on feature branches create Vercel Preview deployments. Review the preview and build output before merging to the production branch. Production deployments should only follow a successful preview and database/security review.

## Contact
- Email: info@techglovia.com
- Phone: +1 9428888079
