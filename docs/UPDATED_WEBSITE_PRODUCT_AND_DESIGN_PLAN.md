# TechGlovia Website — Updated Product, Design & Delivery Plan
**Research refresh:** 18 December 2026  
**Working branch:** `recovery/restore-production-source`  
**Status:** Planning baseline for the next implementation phase; not a claim that all items are already built or tested.

## 1. Product position

TechGlovia should be presented as a North American staffing and technology-solutions company serving the United States and Canada, with two clear business lines:

1. **Talent & workforce solutions** — IT recruitment, non-IT/professional recruitment, contract staffing and permanent hiring.
2. **Technology services** — only the consulting and delivery capabilities TechGlovia can actually provide directly or through disclosed delivery partners.

Recruitment is the primary conversion journey. Do not imply that TechGlovia has the scale, years in business, offices, client portfolio, placement volumes, certifications or delivery capacity of larger benchmark firms.

## 2. Updated benchmark findings

The research set was refreshed against current public company pages and official Google/W3C guidance.

- **Kelly Services:** presents workforce solutions as a portfolio (temporary staffing, direct hire, external workforce programs, RPO, advisory and project/program solutions), with separate employer and job-seeker paths and useful workforce insight content. Borrow the information architecture and clear audience split, not its scale claims.
- **Adecco US:** gives strong prominence to job discovery, candidate tools, staffing models and industry pages. Its onboarding and candidate journey is a useful reference. Do not promise AI resume matching or training features unless TechGlovia builds and supports them.
- **TPD:** demonstrates a clear US/Canada footprint, employer and job-seeker entry points, industry specialization and straightforward staffing model explanations. Do not reproduce its testimonials or metrics.
- **Eastridge:** shows how temporary, direct-hire, professional, industrial and onsite staffing can be explained as distinct solutions, supported by practical employer resources.
- **PeopleReady / Snelling / Fuze HR:** remain useful secondary references for high-volume hiring, simple conversion paths and Canadian staffing context. Re-check their live pages before borrowing any specific interaction pattern.

Official references:
- Kelly: https://www.kellyservices.com/
- Adecco US: https://www.adecco.com/en-us
- TPD: https://tpd.com/
- Eastridge: https://www.eastridge.com/

## 3. Revised design direction

Use an original TechGlovia visual identity rather than copying one competitor.

- Corporate editorial layout: confident typography, clear page hierarchy, deliberate whitespace and strong photography.
- Palette direction: white / warm neutral surfaces, deep navy foundations and a restrained blue accent. Keep the previously approved dark/charcoal + electric-lime identity as a design alternative only until the owner reviews a complete, consistent preview. Do not mix both palettes into one system.
- Use real workplace photography and carefully art-directed image crops; avoid generic AI-looking gradients, abstract blobs, excessive glass effects and repeated template cards.
- Use varied section composition: editorial split hero, service index, industry feature rows, process timeline, job list, employer conversion panel and useful resource cards.
- Motion should explain hierarchy or state: short page transitions, restrained reveal, menu and form feedback, subtle hover. No constant floating or motion that delays access to content.
- Responsive design must be designed at mobile sizes, not merely shrunk from desktop.
- Preserve the supplied company logo and its proportions; do not redraw it.

## 4. Navigation and page architecture

Primary navigation:
- Home
- Services
  - IT Staffing & Recruitment
  - Non-IT Staffing & Recruitment
  - IT Consulting
  - Software Development
  - Managed IT Services
  - Cloud & Database Migration
  - Legacy Modernization
- Industries
- US Staffing
- Canada Staffing
- About
- Careers
- Contact
- Primary CTAs: **Hire Talent** and **Submit Your Resume**

Create dedicated pages only where there is useful, distinct content. Avoid thin SEO pages. Initial page set:
1. Home
2. About
3. IT Staffing & Recruitment
4. Non-IT Staffing & Recruitment
5. Staffing Models
6. US Staffing
7. Canada Staffing
8. Industries
9. Technology Services (with child pages only for confirmed capabilities)
10. Employers / Request Talent
11. Careers / Job Search
12. Job Detail
13. Submit Your Resume
14. Contact
15. Privacy
16. Terms
17. Candidate Data / Equal Opportunity statement as appropriate to actual operating jurisdictions.

## 5. Staffing services and category taxonomy

### IT recruitment
Examples: software engineering, cloud, data, cybersecurity, infrastructure, QA/testing, business analysis, project/product and enterprise applications. Advertise only categories for which TechGlovia can credibly recruit.

### Non-IT / professional recruitment
Start with a manageable taxonomy:
- Administrative & office support
- Finance & accounting
- Human resources
- Customer service / contact centre
- Sales & marketing
- Logistics, supply chain & warehouse
- Manufacturing & production
- Retail & hospitality
- Engineering & skilled trades
- Healthcare administration and support (only if compliant, qualified and operationally supported)

Do not present regulated clinical roles, licensed trades or safety-sensitive work as available without validating credential checks, insurance, local compliance and client delivery capability.

### Staffing models
Explain country-specific models without conflating legal/tax arrangements:
- US: contract, contract-to-hire, direct/permanent hire; W-2 and C2C only where TechGlovia's actual contracting arrangements support them.
- Canada: contract, contract-to-hire, direct/permanent hire; T4 and incorporated C2C only where supported by the actual engagement and compliance model.
Have qualified counsel/payroll partners review jurisdiction-specific descriptions before publishing legal or tax claims.

## 6. Core transactions and workflow design

### Employer request — priority 1
Form fields: contact name, business email, company, country, state/province, hiring location, IT/non-IT, job title, skills/role summary, headcount, employment model, work arrangement, target start date, job description attachment and consent.

Flow:
1. Select Hire Talent.
2. Choose US or Canada.
3. Choose IT or Non-IT.
4. Choose staffing model.
5. Complete requirement details and optional JD upload.
6. Review and submit.
7. Show a reference number and clear next-step message.
8. Send acknowledgement to the employer and notification to the configured company inbox.
9. Store securely and show the request in the admin queue.

Admin statuses: New → Reviewing → In Progress → Candidates Presented → Filled / Closed / Cancelled. Keep internal notes private.

### Candidate application — priority 1
- Keep candidate application account-free (no password or candidate login).
- Job detail pages must show the full role before application.
- Apply form collects only data needed for that specific vacancy: name, email, phone, location, work authorization where relevant, experience, resume and consent.
- Validate allowed file types and size; upload to a private storage bucket.
- Provide a reference number and confirmation.
- Never collect resumes through a generic “join our talent pool” form while falsely implying a live vacancy. If a general resume intake is retained, label its purpose and consent clearly and validate applicable privacy rules.

### Candidate status lookup — priority 2
Reference number plus email verification, with a rate-limited and privacy-safe status response. Do not expose recruiter notes, client names under NDA, or other applicants' data. Implement only after secure server-side authorization and abuse protection are designed.

### Admin operations — priority 1
- Job create/edit/publish/close/expire.
- Candidate application review and secure resume access.
- Employer requirement review.
- Status changes and audit trail.
- Role-based admin authorization, server-side checks and RLS.
- Never expose Supabase service-role credentials in the browser.
- Keep candidate files private and use short-lived signed URLs for authorized review.

## 7. SEO, discovery and content quality

- Unique title, meta description, H1 and useful page copy per page.
- Descriptive, stable URLs and canonical URLs.
- XML sitemap with real canonical public pages and accurate last-modified values.
- Organization structured data on the homepage using verified business details only.
- JobPosting structured data only on a public, single-job detail page with a real, currently open vacancy and matching visible content. Remove or expire markup when the role closes; do not put JobPosting markup on job-list pages.
- Breadcrumbs and relevant internal links.
- Image alt text that describes meaningful images; decorative images should not add noise.
- Publish useful employer and candidate resources based on genuine expertise, not generic AI-generated filler.
- Do not add fake office addresses, phone numbers, reviews, client logos, salary claims, job openings or market statistics.

Google guidance:
- JobPosting: https://developers.google.com/search/docs/appearance/structured-data/job-posting
- Organization: https://developers.google.com/search/docs/appearance/structured-data/organization
- SEO starter guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- People-first content: https://developers.google.com/search/docs/fundamentals/creating-helpful-content

## 8. Performance, accessibility and trust

Target Google's good Core Web Vitals thresholds:
- LCP <= 2.5 seconds
- INP < 200 ms
- CLS < 0.1

Use responsive images, modern formats, lazy-load below-the-fold media, reserve image dimensions, limit animation and avoid unnecessary client-side bundles.

Target WCAG 2.2 AA practices:
- Keyboard-operable navigation, menus and forms.
- Visible focus indicators.
- Semantic headings and landmarks.
- Proper labels, instructions and accessible validation messages.
- Sufficient contrast and no colour-only status cues.
- Reduced-motion support.
- Accessible upload controls and clear error recovery.

Official references:
- Core Web Vitals: https://developers.google.com/search/docs/appearance/core-web-vitals
- WCAG 2.2: https://www.w3.org/TR/WCAG22/

## 9. Trust, privacy and compliance content

Before launch, publish accurate privacy, terms, cookie and equal-opportunity information. Explain why candidate data is collected, who can access it, retention/deletion contact, and whether data may be shared with prospective employers. Get legal review for US state privacy rules, Canadian privacy requirements and staffing/employment obligations applicable to actual operations. Do not promise compliance or certifications that have not been verified.

Add a recruitment fraud notice: TechGlovia does not charge candidates application or placement fees unless a specific lawful, clearly disclosed exception has been reviewed and approved. Never request payment or sensitive banking credentials as a condition of applying.

## 10. Delivery phases and acceptance gates

### Phase 1 — Foundation and design
- Inspect existing app, assets, logo, routes, CSS and Supabase integration.
- Resolve the single approved visual direction and build tokens/components.
- Rework header, navigation, hero, footer, buttons, cards, typography, responsive grids and motion.
- Review screenshots at desktop, tablet and mobile widths.

### Phase 2 — Content and page system
- Rewrite homepage and service pages in original TechGlovia language.
- Build IT / Non-IT, US / Canada and industry content.
- Use capability claims only after owner confirmation.
- Add metadata, internal linking and structured data where eligible.

### Phase 3 — Transactions and admin
- Test employer request end-to-end.
- Test candidate application and private resume upload end-to-end.
- Verify notifications, references, error states, RLS and admin role checks.
- Add candidate status lookup only after threat-model and authorization review.

### Phase 4 — Quality and release
- Production build and automated checks.
- Browser test every navigation path and form.
- Test mobile, keyboard, screen-reader labels, upload failure, network failure and empty states.
- Run Lighthouse and Core Web Vitals checks.
- Validate sitemap, canonical tags, structured data and Search Console.
- Keep changes on the recovery branch and preview until explicit approval; do not merge or deploy production without approval.

## 11. Current scope guardrails

- Existing candidate no-login journey, private Supabase resume storage and admin portal must be preserved.
- Existing employer/candidate mailto fallbacks must not be mistaken for fully functioning database-backed transactions.
- Existing admin 403 issue must be diagnosed from actual response and authorization state, not fixed by weakening RLS.
- Current CSS styling commit is a visual pass only; it has not been confirmed as final by the owner and has not been visually approved across breakpoints.
- Do not fabricate jobs, employer logos, reviews, placement counts, years of experience, offices or capabilities.
