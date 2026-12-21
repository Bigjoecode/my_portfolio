<?php
declare(strict_types=1);

function schema_sql(): array
{
    return [
        "CREATE TABLE IF NOT EXISTS users (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(80) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            last_login DATETIME NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS settings (
            k VARCHAR(80) PRIMARY KEY,
            v MEDIUMTEXT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS projects (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(200) NOT NULL,
            slug VARCHAR(200) NOT NULL UNIQUE,
            category VARCHAR(40) NOT NULL DEFAULT 'full-stack',
            client VARCHAR(160) NULL,
            role VARCHAR(160) NULL,
            year VARCHAR(20) NULL,
            summary TEXT NULL,
            problem MEDIUMTEXT NULL,
            solution MEDIUMTEXT NULL,
            results MEDIUMTEXT NULL,
            metrics TEXT NULL,
            tech TEXT NULL,
            image VARCHAR(255) NULL,
            live_url VARCHAR(500) NULL,
            repo_url VARCHAR(500) NULL,
            video_url VARCHAR(500) NULL,
            featured TINYINT(1) NOT NULL DEFAULT 0,
            published TINYINT(1) NOT NULL DEFAULT 1,
            sort_order INT NOT NULL DEFAULT 0,
            is_sample TINYINT(1) NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NULL ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS experiences (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            kind VARCHAR(30) NOT NULL DEFAULT 'work',
            title VARCHAR(200) NOT NULL,
            org VARCHAR(200) NULL,
            location VARCHAR(120) NULL,
            period VARCHAR(80) NULL,
            description MEDIUMTEXT NULL,
            tags TEXT NULL,
            link VARCHAR(500) NULL,
            sort_order INT NOT NULL DEFAULT 0,
            is_sample TINYINT(1) NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS services (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(160) NOT NULL,
            tagline VARCHAR(255) NULL,
            description TEXT NULL,
            tools TEXT NULL,
            icon VARCHAR(30) NULL,
            sort_order INT NOT NULL DEFAULT 0,
            is_sample TINYINT(1) NOT NULL DEFAULT 0
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS skills (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            category VARCHAR(80) NULL,
            level TINYINT UNSIGNED NOT NULL DEFAULT 80,
            sort_order INT NOT NULL DEFAULT 0,
            is_sample TINYINT(1) NOT NULL DEFAULT 0
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS testimonials (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(160) NOT NULL,
            role VARCHAR(160) NULL,
            company VARCHAR(160) NULL,
            quote TEXT NOT NULL,
            avatar VARCHAR(255) NULL,
            link VARCHAR(500) NULL,
            sort_order INT NOT NULL DEFAULT 0,
            is_sample TINYINT(1) NOT NULL DEFAULT 0
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS messages (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(160) NOT NULL,
            email VARCHAR(200) NOT NULL,
            company VARCHAR(200) NULL,
            topic VARCHAR(120) NULL,
            message TEXT NOT NULL,
            ip VARCHAR(64) NULL,
            is_read TINYINT(1) NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        "CREATE TABLE IF NOT EXISTS login_attempts (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            ip VARCHAR(64) NOT NULL,
            attempted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX (ip, attempted_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    ];
}

function default_settings(): array
{
    return [
        'brand'            => 'Bigjoecode',
        'full_name'        => 'Your Name',
        'headline'         => 'AI automations & software, shipped with quiet precision',
        'role_line'        => 'AI Automation Engineer · Full-Stack Developer',
        'eyebrow'          => 'Open to full-time & contract roles',
        'intro'            => 'I design AI agents and automation systems in n8n, Make and Zapier, and build the fast, search-friendly web and mobile products around them. That means fewer manual hours, more pipeline and software that keeps running.',
        'about'            => "I'm an engineer who sits where AI, automation and product engineering meet.\n\nOn a typical week I'm wiring LLM agents into CRMs with n8n, shipping a Next.js or Laravel app, getting a site's Core Web Vitals into the green, or publishing a React Native build to the stores.\n\nI care about **measurable outcomes**: hours saved, leads captured, milliseconds removed, revenue unlocked. Edit this text in Admin → Profile.",
        'location'         => 'Remote · Worldwide',
        'timezone'         => 'America/New_York',
        'email'            => 'hello@example.com',
        'phone'            => '',
        'availability'     => 'Available for hire',
        'photo'            => '',
        'resume'           => '',
        'rating_text'      => '40+ projects shipped',
        'stat_1_value'     => '6+',  'stat_1_label' => 'Years building software',
        'stat_2_value'     => '40+', 'stat_2_label' => 'Projects delivered',
        'stat_3_value'     => '150+', 'stat_3_label' => 'Automations in production',
        'stat_4_value'     => '12k+', 'stat_4_label' => 'Hours saved for clients',
        'trusted_by'       => 'n8n, Zapier, Make, OpenAI, Claude, LangChain, Next.js, Laravel, React Native, Flutter',
        'hero_cards'       => "AI AUTOMATION | Workflows that run themselves.\nFULL-STACK | Products built to scale.\nSEO & SPEED | 95+ Lighthouse, by default.\nMOBILE | Apps people keep opening.",
        'cta_title'        => "Let's build something that runs itself.",
        'social_github'    => 'https://github.com/Bigjoecode',
        'social_linkedin'  => '',
        'social_x'         => '',
        'social_upwork'    => '',
        'social_youtube'   => '',
        'social_dribbble'  => '',
        'seo_title'        => '',
        'seo_description'  => 'Portfolio of an AI automation engineer (n8n, Make, Zapier), full-stack developer, SEO & web performance specialist, mobile app and software engineer.',
        'accent'           => '#1e3a8a',
        'contact_notify'   => '1',
    ];
}

function seed_content(): void
{
    $services = [
        ['AI Agents & LLM Apps', 'Agents that think, then act.', 'Custom GPT/Claude agents, RAG over company knowledge, AI copilots and chatbots that plug into the tools your team already uses.', 'OpenAI, Claude, LangChain, Pinecone, Vector DBs, Function calling', 'brain'],
        ['Workflow Automation', 'n8n · Make · Zapier', 'End-to-end business automation across sales, ops and support: lead routing, CRM sync, document processing, reporting, with error handling and monitoring built in.', 'n8n, Make, Zapier, Webhooks, APIs, Airtable, HubSpot', 'flow'],
        ['Full-Stack Web Development', 'From schema to pixel.', 'Production web apps with clean architecture, authentication, payments, dashboards and APIs, built to scale and easy to maintain.', 'React, Next.js, Node.js, Laravel, PHP, PostgreSQL, MySQL', 'code'],
        ['SEO & Web Performance', 'Fast sites rank. Fast sites convert.', 'Technical SEO audits, Core Web Vitals optimisation, schema markup and content structure that move rankings and conversion rate.', 'Lighthouse, Search Console, Schema.org, CWV, GA4', 'chart'],
        ['Mobile App Development', 'iOS & Android, one codebase.', 'Cross-platform apps with native feel, offline support, push notifications and store deployment.', 'React Native, Flutter, Expo, Firebase', 'phone'],
        ['Software Engineering', 'Systems that last.', 'API design, integrations, cloud infrastructure, CI/CD and testing: the engineering discipline that keeps products reliable.', 'TypeScript, Python, Docker, AWS, Git, CI/CD', 'cube'],
    ];
    foreach ($services as $i => $s) {
        q('INSERT INTO services (title, tagline, description, tools, icon, sort_order, is_sample) VALUES (?,?,?,?,?,?,1)', [...$s, $i]);
    }

    $projects = [
        ['AI Lead Qualification Agent', 'ai-automation', 'Sample client · B2B SaaS', 'Automation Engineer', '2025',
            'An n8n + GPT agent that scores, enriches and routes every inbound lead in under 30 seconds.',
            "Sales reps were spending hours a day manually researching and qualifying inbound leads, and hot leads waited too long for a reply.",
            "- n8n workflow triggered by form + email webhooks\n- Enrichment via Clearbit and LinkedIn data, then an LLM scoring prompt with structured JSON output\n- Auto-routing to the right rep in HubSpot plus a Slack alert with a summary\n- Error branch with retries and a daily health report",
            "Response time dropped from hours to seconds and reps now only touch qualified leads.",
            "Response time | < 30s\nHours saved / month | 120+\nLead-to-meeting rate | +38%",
            'n8n, OpenAI, HubSpot, Slack, Clearbit, Webhooks', 1],
        ['Ops Automation Suite', 'ai-automation', 'Sample client · E-commerce', 'Automation Consultant', '2024',
            '27 Make & Zapier scenarios that connect Shopify, Airtable, QuickBooks and support, with no more copy-paste.',
            "The operations team was re-keying orders, invoices and support tickets between five tools.",
            "- Mapped every manual process and prioritised by hours/week\n- Built Make scenarios for order sync, invoicing and inventory alerts\n- Zapier for lightweight team triggers; AI ticket triage with sentiment tagging",
            "Manual data entry was effectively eliminated and month-end close went from days to hours.",
            "Scenarios shipped | 27\nManual entry removed | 95%\nMonth-end close | 4d → 6h",
            'Make, Zapier, Shopify, Airtable, QuickBooks, OpenAI', 1],
        ['SaaS Analytics Dashboard', 'full-stack', 'Sample client · Fintech', 'Full-Stack Developer', '2024',
            'A real-time multi-tenant analytics platform with role-based access, Stripe billing and a public API.',
            "The client needed to replace spreadsheets with a secure, multi-tenant product customers would pay for.",
            "- Next.js front end with server components and streaming charts\n- Node/PostgreSQL API with row-level tenancy\n- Stripe subscriptions, audit log, SSO",
            "Launched to paying customers in 10 weeks.",
            "Time to launch | 10 weeks\nP95 API latency | 120ms\nUptime | 99.98%",
            'Next.js, TypeScript, Node.js, PostgreSQL, Stripe, Docker', 1],
        ['Core Web Vitals Rescue', 'seo', 'Sample client · Publisher', 'SEO & Performance Engineer', '2024',
            'Took a content site from failing Core Web Vitals to a 98 Lighthouse score, and organic traffic followed.',
            "Slow pages and layout shift were hurting rankings and ad revenue.",
            "- Image pipeline (AVIF/WebP, responsive sizes, lazy-loading)\n- Removed render-blocking JS, critical CSS, font strategy\n- Schema markup and internal-linking overhaul",
            "All CWV went green and organic sessions grew within one quarter.",
            "Lighthouse | 41 → 98\nLCP | 4.8s → 1.2s\nOrganic traffic | +64%",
            'Lighthouse, Search Console, Schema.org, Cloudflare, WordPress', 0],
        ['Field Service Mobile App', 'mobile', 'Sample client · Logistics', 'Mobile Developer', '2023',
            'An offline-first React Native app for technicians: jobs, photos, signatures and sync.',
            "Technicians worked from paper forms and spotty connections.",
            "- React Native + Expo with offline queue and background sync\n- Camera, e-signature and GPS check-in\n- Push notifications and admin web console",
            "Paperwork disappeared and jobs per day went up.",
            "Jobs / tech / day | +22%\nApp store rating | 4.8★\nOffline reliability | 100%",
            'React Native, Expo, Firebase, Node.js', 0],
        ['Document Processing Pipeline', 'software', 'Sample client · Legal', 'Software Engineer', '2023',
            'A Python service that extracts, classifies and files thousands of documents per day with LLMs.',
            "Paralegals manually sorted and renamed incoming documents.",
            "- Python workers with queue-based processing\n- OCR + LLM classification and entity extraction\n- Human-in-the-loop review UI for low-confidence items",
            "Processing time fell by an order of magnitude.",
            "Docs / day | 3,000+\nAccuracy | 97%\nProcessing time | -90%",
            'Python, FastAPI, OpenAI, Redis, AWS, Docker', 0],
    ];
    foreach ($projects as $i => $p) {
        [$title, $cat, $client, $role, $year, $summary, $problem, $solution, $results, $metrics, $tech, $featured] = $p;
        q('INSERT INTO projects (title, slug, category, client, role, year, summary, problem, solution, results, metrics, tech, featured, published, sort_order, is_sample)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,1)',
            [$title, slugify($title), $cat, $client, $role, $year, $summary, $problem, $solution, $results, $metrics, $tech, $featured, $i]);
    }

    $exp = [
        ['work', 'Senior AI Automation Engineer', 'Your Company', 'Remote', '2024 — Present', "- Designed and shipped AI agents and n8n workflows across sales and ops\n- Replace this sample with your real role in Admin → Experience", 'n8n, OpenAI, Claude, Make'],
        ['work', 'Full-Stack Developer', 'Previous Company', 'Hybrid', '2021 — 2024', "- Built and maintained production web apps and APIs\n- Led performance and SEO improvements", 'React, Next.js, Laravel, MySQL'],
        ['milestone', 'Crossed 100 automations in production', '', '', '2024', 'Add milestones like awards, launches, talks or big wins.', ''],
        ['certification', 'Zapier / Make / n8n Certification', 'Issuer', '', '2024', 'Add your certifications with a credential link.', ''],
        ['education', 'B.Sc. Computer Science', 'Your University', '', '2016 — 2020', '', ''],
    ];
    foreach ($exp as $i => $x) {
        q('INSERT INTO experiences (kind, title, org, location, period, description, tags, sort_order, is_sample) VALUES (?,?,?,?,?,?,?,?,1)', [...$x, $i]);
    }

    $skills = [
        'AI & Automation' => ['n8n' => 95, 'Make (Integromat)' => 92, 'Zapier' => 92, 'OpenAI / GPT' => 90, 'Claude' => 88, 'LangChain / RAG' => 82],
        'Frontend'        => ['React' => 90, 'Next.js' => 88, 'TypeScript' => 85, 'Tailwind CSS' => 90],
        'Backend'         => ['Node.js' => 88, 'PHP / Laravel' => 88, 'Python' => 82, 'PostgreSQL / MySQL' => 85],
        'Mobile'          => ['React Native' => 85, 'Flutter' => 75],
        'SEO & Performance' => ['Technical SEO' => 90, 'Core Web Vitals' => 92, 'Schema markup' => 85],
        'DevOps'          => ['Docker' => 80, 'AWS' => 75, 'CI/CD' => 80],
    ];
    $o = 0;
    foreach ($skills as $cat => $list) {
        foreach ($list as $name => $lvl) {
            q('INSERT INTO skills (name, category, level, sort_order, is_sample) VALUES (?,?,?,?,1)', [$name, $cat, $lvl, $o++]);
        }
    }
}
