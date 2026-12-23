# Joseph · Portfolio + Admin CMS (Cloudflare Pages)

A fast portfolio site with a full admin panel, running entirely on Cloudflare's free tier:

| Piece | Cloudflare service |
|---|---|
| Pages + admin (server-rendered) | **Pages Functions** (`functions/[[path]].js` → `src/app.js`) |
| Content, messages, sessions | **D1** database `portfolio-db` |
| Uploaded photos & CV | **KV** namespace bound as `MEDIA` |
| CSS / JS | static files in `public/assets` |

Live: https://joseph-portfolio.pages.dev · Admin: `/admin`

## Features
- **Public site**, inspired by the Lumora template from getlayers.ai and done in navy: animated hero with a portrait, a live local-time pill, a rotating glass card, a tools marquee, proof counters, expertise cards, a live **AI-automation workflow animation** (n8n/Make/Zapier style), filterable projects with case-study pages (`/project/<slug>`), an experience and milestone timeline, skills, testimonials, an about section with a CV download and an AJAX contact form.
- **Admin**: dashboard with a hire-readiness checklist; add, edit and delete Projects, Experience & Milestones, Expertise Areas, Skills and Testimonials; Profile & Site settings (photo, CV, headline, stats, socials, SEO, accent colour); Messages inbox; Account settings.
- **SEO**: server-rendered HTML, JSON-LD (Person / CreativeWork), Open Graph tags, canonical URLs, `sitemap.xml`, `robots.txt`.
- **Security**: PBKDF2 password hashing, server-side sessions in D1, CSRF tokens and origin checks on every form, login rate limiting, auto-escaping templates, uploads checked by file signature, and a one-time setup protected by a `SETUP_KEY` secret.

## Local development
```bash
npm install
echo SETUP_KEY=choose-a-key > .dev.vars
npm run db:migrate:local
npx wrangler d1 execute portfolio-db --local --file seed/content.local.sql   # optional content
npm run dev        # http://localhost:8788  → /admin/setup to create your admin
```

## Deploy
```bash
npx wrangler login
npx wrangler d1 create portfolio-db            # put the id in wrangler.toml
npx wrangler kv namespace create MEDIA         # put the id in wrangler.toml
npm run db:migrate                             # create tables on the live DB
npx wrangler pages project create joseph-portfolio --production-branch main
npx wrangler pages secret put SETUP_KEY --project-name joseph-portfolio
npm run deploy
```
Then open `https://joseph-portfolio.pages.dev/admin/setup`, enter the setup key and create your admin. Setup locks itself once an admin exists.

## Content tips for hiring managers
- Lead every project summary with the **outcome** ("cut response time to 30s") and add 2-3 metrics as `Label | Value` lines.
- Add a Loom or YouTube demo URL to automation projects; the case-study page embeds it.
- Upload a tall portrait (a transparent PNG/WebP works best) in Admin → Profile & Site.

> The original PHP/MySQL version is in git history (commit `f715717`).

## Project mockups

Generate a device mockup (desktop browser + phone) from any live site, then upload it as the project's cover image in `/admin`:

```
npm run mockup -- my-project https://example.com
```

The image is written to `tools/out/my-project-mockup.webp`. It needs Microsoft Edge installed (used headless).

From your own screenshots (apps, dashboards, anything without a public URL):

```
npm run mockup:images -- phones tools/out/app.webp s1.png s2.png s3.png
npm run mockup:images -- window tools/out/tool.webp screen.png "App name"
```

## Contact form notifications

Messages are always saved and shown in **Admin → Messages**. To also be notified, set one or both secrets:

```
npx wrangler pages secret put RESEND_API_KEY --project-name chukwuemeka-joseph      # email via resend.com
npx wrangler pages secret put NOTIFY_WEBHOOK_URL --project-name chukwuemeka-joseph  # JSON POST to n8n / Make / Zapier / Slack
```

Email goes to the contact email in Admin → Profile (override with `NOTIFY_EMAIL`). Without a verified domain, Resend's
`onboarding@resend.dev` sender only delivers to the address the Resend account was created with. Redeploy after setting a secret.
