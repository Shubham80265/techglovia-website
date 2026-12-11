# TechGlovia — global recruitment website

TechGlovia connects employers and candidates through IT and non-IT recruitment across Canada, the United States and the United Kingdom.

## Stack
- React 18 + Vite
- Supabase Auth, Postgres, Row Level Security and private Storage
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

## Vercel configuration
The Vercel project is connected to this repository. Set the project root to the directory containing this `package.json`, use `npm run build`, and publish `dist`.

Required browser-safe environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (publishable/anon key only)

Never place a Supabase service-role key in frontend code or Vercel variables prefixed with `VITE_`. The deployed `manage-admin-users` Edge Function uses the Supabase server-side service role environment variable internally.

## Main features
- Responsive branded public website and recruitment service information
- Job listings loaded from Supabase with text, category and market filters
- Public candidate application form with no account or password required; resumes are stored privately for administrator review
- Candidate self-service portal at `/candidate-portal` for profile updates, password recovery and resume access
- Employer hiring enquiry form
- Admin portal at `/admin` for job management, candidate review, employer enquiries, device sessions, security activity and administrator invitations/revocation
- Search metadata, Organization/EmploymentAgency structured data, sitemap and robots directives

## Supabase security
- Keep Row Level Security enabled on all application tables.
- Candidate profile reads and writes are scoped to the signed-in candidate's own user ID.
- Resume files are stored in the private `candidate-resumes` bucket; do not make the bucket public.
- Administrator accounts use `app_metadata.role = 'admin'`; never trust user-editable `user_metadata` for authorization.
- The `manage-admin-users` Edge Function checks the caller's administrator role and active device-session record before listing, inviting or revoking administrators.
- The Admin Portal tracks device sessions and audit events. Review RLS policies and storage policies before changing them.
- Do not upload unnecessary sensitive identity or financial information.

## Candidate onboarding
Candidates choose their own password during registration. If Supabase email confirmation is enabled, the user verifies their email and then signs in at `/candidate-portal` to complete their profile and upload their resume. If confirmation is disabled, profile and resume submission can complete immediately.

## Deployment workflow
Changes on feature branches create Vercel Preview deployments. Review the preview and build output before merging to the production branch. Production deployments should only follow a successful preview and database/security review.

## Contact
- Email: Hr@techglovia.com
- Phone: +1 9428888079
