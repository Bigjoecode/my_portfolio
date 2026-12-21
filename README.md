# Portfolio + Admin CMS

A fast, dependency-free portfolio site (PHP 8 + MySQL) with a full admin panel.
The design is inspired by the Lumora template from getlayers.ai: a soft grey canvas, an orange glow, bold tight type, glass pills and near-black sections.

## Features
- **Public site**: animated hero with a portrait, a live local-time pill, a rotating glass card, a tools marquee, proof counters, expertise cards, a live **AI-automation workflow animation** (n8n/Make/Zapier style), filterable projects, case-study pages, an experience and milestone timeline, skills, testimonials, an about section with a CV download and an AJAX contact form.
- **Admin** (`/admin`): dashboard with a hire-readiness checklist; add, edit and delete Projects, Experience & Milestones, Expertise Areas, Skills and Testimonials; Profile & Site settings (photo, CV, headline, stats, socials, SEO, accent colour); Messages inbox; Account settings.
- **SEO and performance**: JSON-LD (Person / CreativeWork), Open Graph tags, a canonical URL, semantic HTML and no JS framework. Assets are cache-busted and images are lazy-loaded.
- **Security**: password hashing, CSRF on every form, login rate limiting, session timeout, prepared statements, escaped output, MIME-checked uploads, no script execution in `/uploads`.

## Run locally (XAMPP)
1. Start **Apache** and **MySQL** in the XAMPP Control Panel.
2. Open http://localhost/portfolio/install.php, create your admin account and (optionally) load the sample content.
3. Log in at http://localhost/portfolio/admin/

The database `portfolio` is created automatically. To use other credentials, create `config.local.php`:
```php
<?php return ['db_host' => 'localhost', 'db_name' => 'portfolio', 'db_user' => 'user', 'db_pass' => 'secret'];
```

## Deploy
Upload the files to any PHP 8.1+ host with MySQL, add `config.local.php` with the host's DB credentials, then visit `/install.php`. The installer locks itself once an admin exists.

## Content tips for hiring managers
- Lead every project summary with the **outcome** ("cut response time to 30s") and add 2-3 metrics as `Label | Value` lines.
- Add a Loom or YouTube demo URL to automation projects; the case-study page embeds it.
- Upload a tall portrait (a transparent PNG/WebP works best) in Admin → Profile.
