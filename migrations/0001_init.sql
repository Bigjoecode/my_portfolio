-- Schema for Cloudflare D1 (SQLite)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  last_login TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  csrf TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  k TEXT PRIMARY KEY,
  v TEXT
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'full-stack',
  client TEXT, role TEXT, year TEXT,
  summary TEXT, problem TEXT, solution TEXT, results TEXT,
  metrics TEXT, tech TEXT, image TEXT,
  live_url TEXT, repo_url TEXT, video_url TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS experiences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'work',
  title TEXT NOT NULL,
  org TEXT, location TEXT, period TEXT, description TEXT, tags TEXT, link TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  tagline TEXT, description TEXT, tools TEXT, icon TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT,
  level INTEGER NOT NULL DEFAULT 80,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS testimonials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  role TEXT, company TEXT,
  quote TEXT NOT NULL,
  avatar TEXT, link TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT, topic TEXT,
  message TEXT NOT NULL,
  ip TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT NOT NULL,
  attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_login_ip ON login_attempts (ip, attempted_at);
CREATE INDEX IF NOT EXISTS idx_msg_ip ON messages (ip, created_at);

-- Default site settings (INSERT OR IGNORE keeps anything you've already edited)
INSERT OR IGNORE INTO settings (k, v) VALUES
 ('brand','Bigjoecode'),
 ('full_name','Your Name'),
 ('headline','AI automations & software, shipped with quiet precision'),
 ('role_line','AI Automation Engineer · Full-Stack Developer'),
 ('eyebrow','Open to full-time & contract roles'),
 ('intro','I design AI agents and automation systems in n8n, Make and Zapier, and build the fast, search-friendly web and mobile products around them. That means fewer manual hours, more pipeline and software that keeps running.'),
 ('about','I''m an engineer who sits where AI, automation and product engineering meet.

On a typical week I''m wiring LLM agents into CRMs with n8n, shipping a Next.js or Laravel app, getting a site''s Core Web Vitals into the green, or publishing a React Native build to the stores.

I care about **measurable outcomes**: hours saved, leads captured, milliseconds removed, revenue unlocked. Edit this text in Admin → Profile.'),
 ('location','Remote · Worldwide'),
 ('timezone','America/New_York'),
 ('email','joe.techprojects@gmail.com'),
 ('phone',''),
 ('availability','Available for hire'),
 ('photo',''),
 ('resume',''),
 ('rating_text','40+ projects shipped'),
 ('stat_1_value','6+'),('stat_1_label','Years building software'),
 ('stat_2_value','40+'),('stat_2_label','Projects delivered'),
 ('stat_3_value','150+'),('stat_3_label','Automations in production'),
 ('stat_4_value','12k+'),('stat_4_label','Hours saved for clients'),
 ('trusted_by','n8n, Zapier, Make, OpenAI, Claude, LangChain, Next.js, Laravel, React Native, Flutter'),
 ('hero_cards','AI AUTOMATION | Workflows that run themselves.
FULL-STACK | Products built to scale.
SEO & SPEED | 95+ Lighthouse, by default.
MOBILE | Apps people keep opening.'),
 ('cta_title','Let''s build something that runs itself.'),
 ('social_github','https://github.com/Bigjoecode'),
 ('social_linkedin',''),('social_x',''),('social_upwork',''),('social_youtube',''),('social_dribbble',''),
 ('seo_title',''),
 ('seo_description','Portfolio of an AI automation engineer (n8n, Make, Zapier), full-stack developer, SEO & web performance specialist, mobile app and software engineer.'),
 ('accent','#1e3a8a');
