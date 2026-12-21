<?php
declare(strict_types=1);
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/partials.php';

if (!db_ready()) {
    redirect(url('install.php'));
}

$projects     = q('SELECT * FROM projects WHERE published = 1 ORDER BY featured DESC, sort_order ASC, id DESC')->fetchAll();
$services     = q('SELECT * FROM services ORDER BY sort_order ASC, id ASC')->fetchAll();
$experiences  = q('SELECT * FROM experiences ORDER BY sort_order ASC, id DESC')->fetchAll();
$skillsRows   = q('SELECT * FROM skills ORDER BY sort_order ASC, level DESC')->fetchAll();
$testimonials = q('SELECT * FROM testimonials ORDER BY sort_order ASC, id DESC')->fetchAll();

$skills = [];
foreach ($skillsRows as $s) {
    $skills[$s['category'] ?: 'Other'][] = $s;
}

$cats     = project_categories();
$usedCats = array_values(array_unique(array_column($projects, 'category')));
$name     = setting('full_name', 'Your Name');
$brand    = setting('brand', 'Portfolio');
$role     = setting('role_line');
$photo    = setting('photo');
$resume   = setting('resume');
$tools    = csv_list(setting('trusted_by'));
$cards    = pairs(setting('hero_cards'));
$title    = setting('seo_title', $name . ' · ' . $role);
$desc     = setting('seo_description', setting('intro'));

$person = [
    '@context' => 'https://schema.org',
    '@type' => 'Person',
    'name' => $name,
    'jobTitle' => $role,
    'description' => setting('intro'),
    'url' => url(''),
    'email' => setting('email') ? 'mailto:' . setting('email') : null,
    'image' => $photo ? upload_url($photo) : null,
    'sameAs' => array_values(array_column(socials(), 'url')),
    'knowsAbout' => array_values(array_unique(array_merge(array_column($services, 'title'), array_column($skillsRows, 'name')))),
];
$person = array_filter($person, fn($v) => $v !== null && $v !== []);

site_head($title, $desc, '', $photo ? upload_url($photo) : null, [$person]);
?>
<body class="is-loading">
<div class="loader" aria-hidden="true"><span class="logo-star">✦</span><span class="loader-name"><?= e($brand) ?></span></div>
<?php site_nav(true); ?>

<!-- ============ HERO ============ -->
<section class="hero" id="top">
    <div class="hero-bg" aria-hidden="true">
        <div class="blob blob-1"></div>
        <div class="blob blob-2"></div>
        <div class="ring"></div>
    </div>

    <div class="hero-portrait" aria-hidden="<?= $photo ? 'false' : 'true' ?>">
        <?php if ($photo): ?>
            <img src="<?= e(upload_url($photo)) ?>" alt="Portrait of <?= e($name) ?>" fetchpriority="high">
        <?php else: ?>
            <svg viewBox="0 0 400 520" class="silhouette" role="img" aria-label="Portrait placeholder">
                <defs>
                    <linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a2a2a"/><stop offset="1" stop-color="#0c0c0c"/></linearGradient>
                    <radialGradient id="rim" cx=".7" cy=".3" r=".8"><stop offset="0" stop-color="var(--accent)" stop-opacity=".55"/><stop offset=".6" stop-color="var(--accent)" stop-opacity="0"/></radialGradient>
                </defs>
                <path fill="url(#sg)" d="M200 40c58 0 98 44 98 108 0 44-18 80-44 100l-4 26c64 14 118 50 140 110 6 18 10 40 10 60v76H0v-76c0-20 4-42 10-60 22-60 76-96 140-110l-4-26c-26-20-44-56-44-100 0-64 40-108 98-108z"/>
                <path fill="url(#rim)" d="M200 40c58 0 98 44 98 108 0 44-18 80-44 100l-4 26c64 14 118 50 140 110 6 18 10 40 10 60v76H0v-76c0-20 4-42 10-60 22-60 76-96 140-110l-4-26c-26-20-44-56-44-100 0-64 40-108 98-108z"/>
            </svg>
        <?php endif; ?>
    </div>

    <div class="hero-word" aria-hidden="true"><span style="--n:<?= max(4, mb_strlen($brand)) ?>"><?= e(strtoupper($brand)) ?></span></div>

    <div class="hero-inner">
        <div class="hero-left">
            <p class="eyebrow reveal"><span class="live-dot"></span><?= e(setting('eyebrow')) ?></p>
            <h1 class="hero-title split"><?= e(setting('headline')) ?></h1>
            <p class="hero-intro reveal"><?= e(setting('intro')) ?></p>
            <div class="proof reveal">
                <span class="stars" aria-label="5 stars">★★★★★</span>
                <span><?= e(setting('rating_text')) ?></span>
            </div>
            <div class="cta-row reveal">
                <a href="#contact" class="btn btn-dark magnetic">Let's Talk <span class="btn-ico"><?= icon('arrow') ?></span></a>
                <a href="#work" class="btn btn-ghost magnetic">View Work</a>
                <?php if ($resume): ?><a href="<?= e(upload_url($resume)) ?>" class="btn btn-ghost magnetic" target="_blank"><?= icon('download') ?> CV</a><?php endif; ?>
            </div>
        </div>

        <aside class="hero-right">
            <?php if ($cards): ?>
            <div class="glass-card reveal" id="heroCard">
                <div class="gc-thumb"><span class="logo-star">✦</span></div>
                <div class="gc-body">
                    <?php foreach ($cards as $i => $c): ?>
                        <div class="gc-slide <?= $i === 0 ? 'on' : '' ?>">
                            <small><?= e($c['label']) ?></small>
                            <b><?= e($c['value']) ?></b>
                        </div>
                    <?php endforeach; ?>
                    <div class="gc-foot">
                        <div class="gc-dots"><?php foreach ($cards as $i => $c): ?><i class="<?= $i === 0 ? 'on' : '' ?>"></i><?php endforeach; ?></div>
                        <div class="gc-arrows">
                            <button class="gc-prev" aria-label="Previous"><?= icon('arrow') ?></button>
                            <button class="gc-next" aria-label="Next"><?= icon('arrow') ?></button>
                        </div>
                    </div>
                </div>
            </div>
            <?php endif; ?>
            <?php if ($tools): ?>
            <div class="trusted reveal">
                <p>Ships with</p>
                <ul><?php foreach (array_slice($tools, 0, 8) as $t): ?><li><span class="tdot"></span><?= e($t) ?></li><?php endforeach; ?></ul>
            </div>
            <?php endif; ?>
            <?php if (setting('availability')): ?>
                <div class="avail reveal"><span class="live-dot"></span><?= e(setting('availability')) ?> · <?= e(setting('location')) ?></div>
            <?php endif; ?>
        </aside>
    </div>

    <a href="#stats" class="scroll-hint" aria-label="Scroll down"><span></span></a>
</section>

<!-- ============ MARQUEE ============ -->
<?php if ($tools): ?>
<div class="marquee" aria-hidden="true">
    <div class="marquee-track">
        <?php for ($r = 0; $r < 2; $r++): foreach ($tools as $t): ?><span><?= e($t) ?></span><i>✦</i><?php endforeach; endfor; ?>
    </div>
</div>
<?php endif; ?>

<div class="dark">
<!-- ============ STATS ============ -->
<section class="stats container" id="stats">
    <?php for ($i = 1; $i <= 4; $i++): $v = setting("stat_{$i}_value"); if ($v === '') continue; ?>
        <div class="stat reveal">
            <b class="count" data-count="<?= e($v) ?>"><?= e($v) ?></b>
            <span><?= e(setting("stat_{$i}_label")) ?></span>
        </div>
    <?php endfor; ?>
</section>

<!-- ============ EXPERTISE ============ -->
<?php if ($services): ?>
<section class="section container" id="expertise">
    <div class="section-head">
        <p class="kicker reveal">01 — Expertise</p>
        <h2 class="section-title split">One engineer. The whole stack, from AI agents to app stores.</h2>
    </div>
    <div class="services">
        <?php foreach ($services as $i => $s): ?>
            <article class="service spot reveal" style="--d:<?= $i * 60 ?>ms">
                <div class="service-top">
                    <span class="service-ico"><?= icon($s['icon'] ?: 'spark') ?></span>
                    <span class="service-n">0<?= $i + 1 ?></span>
                </div>
                <h3><?= e($s['title']) ?></h3>
                <?php if ($s['tagline']): ?><p class="service-tag"><?= e($s['tagline']) ?></p><?php endif; ?>
                <p><?= e($s['description']) ?></p>
                <ul class="chips"><?php foreach (csv_list($s['tools']) as $t): ?><li><?= e($t) ?></li><?php endforeach; ?></ul>
            </article>
        <?php endforeach; ?>
    </div>
</section>
<?php endif; ?>

<!-- ============ AUTOMATION SHOWCASE ============ -->
<section class="section container flow-section" id="automation">
    <div class="section-head split-head">
        <div>
            <p class="kicker reveal">02 — How I automate</p>
            <h2 class="section-title split">Workflows that think, decide and act while your team sleeps.</h2>
        </div>
        <p class="section-sub reveal">A live view of a typical AI automation I build in <b>n8n</b>, <b>Make</b> or <b>Zapier</b>: an event comes in, an LLM agent reasons over it, and the right systems update automatically, with retries, logging and human-in-the-loop where it matters.</p>
    </div>
    <div class="flow reveal" id="flow">
        <svg class="flow-lines" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true">
            <path id="e1" d="M120 210 C 260 210, 300 210, 440 210"/>
            <path id="e2" d="M540 210 C 680 210, 700 80, 840 80"/>
            <path id="e3" d="M540 210 C 680 210, 700 210, 840 210"/>
            <path id="e4" d="M540 210 C 680 210, 700 340, 840 340"/>
        </svg>
        <div class="node n-trigger" style="--x:2%;--y:210" data-step="0"><span class="node-ico"><?= icon('bolt') ?></span><div><small>Trigger</small><b>New lead · Webhook</b></div></div>
        <div class="node n-ai" style="--x:37%;--y:210" data-step="1"><span class="node-ico"><?= icon('brain') ?></span><div><small>AI Agent</small><b>Qualify · Enrich · Score</b></div><span class="node-pulse"></span></div>
        <div class="node" style="--x:79%;--y:80" data-step="2"><span class="node-ico"><?= icon('cube') ?></span><div><small>CRM</small><b>Create deal</b></div></div>
        <div class="node" style="--x:79%;--y:210" data-step="2"><span class="node-ico"><?= icon('mail') ?></span><div><small>Email</small><b>Personalised reply</b></div></div>
        <div class="node" style="--x:79%;--y:340" data-step="2"><span class="node-ico"><?= icon('flow') ?></span><div><small>Slack</small><b>Alert sales rep</b></div></div>
        <div class="flow-log" aria-live="off"><div class="flow-log-head"><span></span><span></span><span></span> execution.log</div><pre id="flowLog"></pre></div>
    </div>
</section>

<!-- ============ WORK ============ -->
<?php if ($projects): ?>
<section class="section container" id="work">
    <div class="section-head split-head">
        <div>
            <p class="kicker reveal">03 — Selected work</p>
            <h2 class="section-title split">Outcomes, not just outputs.</h2>
        </div>
        <div class="filters reveal" role="tablist">
            <button class="on" data-filter="all">All <sup><?= count($projects) ?></sup></button>
            <?php foreach ($cats as $k => $l): if (!in_array($k, $usedCats, true)) continue; ?>
                <button data-filter="<?= e($k) ?>"><?= e($l) ?></button>
            <?php endforeach; ?>
        </div>
    </div>
    <div class="work-grid">
        <?php foreach ($projects as $i => $p):
            $metrics = array_slice(pairs($p['metrics']), 0, 3);
            $href = url('project.php?slug=' . rawurlencode($p['slug']));
            ?>
            <a class="work-card reveal <?= $p['featured'] ? 'featured' : '' ?>" href="<?= e($href) ?>" data-cat="<?= e($p['category']) ?>">
                <div class="work-media">
                    <?php if ($p['image']): ?>
                        <img src="<?= e(upload_url($p['image'])) ?>" alt="<?= e($p['title']) ?>" loading="lazy" decoding="async">
                    <?php else: ?>
                        <div class="work-gen cat-<?= e($p['category']) ?>">
                            <span class="wg-ico"><?= icon(['ai-automation' => 'flow', 'full-stack' => 'code', 'seo' => 'chart', 'mobile' => 'phone', 'software' => 'cube'][$p['category']] ?? 'spark') ?></span>
                            <span class="wg-title"><?= e($p['title']) ?></span>
                        </div>
                    <?php endif; ?>
                    <span class="work-cat"><?= e($cats[$p['category']] ?? $p['category']) ?></span>
                    <span class="work-go"><?= icon('arrow-ur') ?></span>
                </div>
                <div class="work-body">
                    <div class="work-meta"><span><?= e($p['client']) ?></span><span><?= e($p['year']) ?></span></div>
                    <h3><?= e($p['title']) ?></h3>
                    <p><?= e($p['summary']) ?></p>
                    <?php if ($metrics): ?>
                        <dl class="metrics">
                            <?php foreach ($metrics as $m): ?><div><dt><?= e($m['label']) ?></dt><dd><?= e($m['value']) ?></dd></div><?php endforeach; ?>
                        </dl>
                    <?php endif; ?>
                </div>
            </a>
        <?php endforeach; ?>
    </div>
</section>
<?php endif; ?>
</div><!-- /dark -->

<!-- ============ EXPERIENCE ============ -->
<?php if ($experiences):
    $kinds = ['work' => 'Experience', 'milestone' => 'Milestones', 'certification' => 'Certifications', 'education' => 'Education'];
    $present = array_unique(array_column($experiences, 'kind'));
    ?>
<section class="section container" id="experience">
    <div class="section-head split-head">
        <div>
            <p class="kicker reveal">04 — Journey</p>
            <h2 class="section-title split">Experience &amp; milestones</h2>
        </div>
        <div class="filters light reveal">
            <button class="on" data-tl="all">All</button>
            <?php foreach ($kinds as $k => $l): if (!in_array($k, $present, true)) continue; ?><button data-tl="<?= $k ?>"><?= $l ?></button><?php endforeach; ?>
        </div>
    </div>
    <ol class="timeline">
        <?php foreach ($experiences as $x): ?>
            <li class="tl-item reveal" data-kind="<?= e($x['kind']) ?>">
                <div class="tl-when"><?= e($x['period']) ?></div>
                <div class="tl-dot"><span class="tl-kind k-<?= e($x['kind']) ?>"></span></div>
                <div class="tl-body">
                    <span class="tl-label"><?= e($kinds[$x['kind']] ?? $x['kind']) ?></span>
                    <h3><?= e($x['title']) ?><?php if ($x['org']): ?> <span>· <?= e($x['org']) ?></span><?php endif; ?></h3>
                    <?php if ($x['location']): ?><p class="muted small"><?= e($x['location']) ?></p><?php endif; ?>
                    <div class="rich"><?= rich($x['description']) ?></div>
                    <?php if ($x['tags']): ?><ul class="chips light"><?php foreach (csv_list($x['tags']) as $t): ?><li><?= e($t) ?></li><?php endforeach; ?></ul><?php endif; ?>
                    <?php if ($x['link']): ?><a class="tl-link" href="<?= e($x['link']) ?>" target="_blank" rel="noopener">View <?= icon('arrow-ur') ?></a><?php endif; ?>
                </div>
            </li>
        <?php endforeach; ?>
    </ol>
</section>
<?php endif; ?>

<!-- ============ SKILLS ============ -->
<?php if ($skills): ?>
<section class="section container" id="skills">
    <div class="section-head">
        <p class="kicker reveal">05 — Toolkit</p>
        <h2 class="section-title split">Skills I use every week</h2>
    </div>
    <div class="skills">
        <?php foreach ($skills as $group => $list): ?>
            <div class="skill-group reveal">
                <h3><?= e($group) ?></h3>
                <?php foreach ($list as $s): ?>
                    <div class="skill">
                        <div class="skill-row"><span><?= e($s['name']) ?></span><small><?= (int)$s['level'] ?>%</small></div>
                        <div class="bar"><i style="--w:<?= (int)$s['level'] ?>%"></i></div>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endforeach; ?>
    </div>
</section>
<?php endif; ?>

<!-- ============ TESTIMONIALS ============ -->
<?php if ($testimonials): ?>
<section class="section testimonials" id="testimonials">
    <div class="container">
        <p class="kicker reveal">06 — Kind words</p>
        <div class="t-track">
            <?php foreach ($testimonials as $t): ?>
                <figure class="t-card reveal">
                    <blockquote>“<?= e($t['quote']) ?>”</blockquote>
                    <figcaption>
                        <?php if ($t['avatar']): ?><img src="<?= e(upload_url($t['avatar'])) ?>" alt="" loading="lazy"><?php else: ?><span class="t-av"><?= e(mb_substr($t['name'], 0, 1)) ?></span><?php endif; ?>
                        <div><b><?= e($t['name']) ?></b><small><?= e(trim($t['role'] . ($t['company'] ? ' · ' . $t['company'] : ''), ' ·')) ?></small></div>
                    </figcaption>
                </figure>
            <?php endforeach; ?>
        </div>
    </div>
</section>
<?php endif; ?>

<!-- ============ ABOUT ============ -->
<section class="section container about" id="about">
    <div class="about-photo reveal">
        <?php if ($photo): ?><img src="<?= e(upload_url($photo)) ?>" alt="<?= e($name) ?>" loading="lazy"><?php else: ?><div class="about-ph"><span><?= e(mb_substr($name, 0, 1)) ?></span></div><?php endif; ?>
        <div class="about-badge"><span class="live-dot"></span><?= e(setting('availability', 'Open to opportunities')) ?></div>
    </div>
    <div class="about-text">
        <p class="kicker reveal">About</p>
        <h2 class="section-title split">Hi, I'm <?= e($name) ?>.</h2>
        <div class="rich lead reveal"><?= rich(setting('about')) ?></div>
        <dl class="facts reveal">
            <div><dt>Based in</dt><dd><?= e(setting('location')) ?></dd></div>
            <div><dt>Focus</dt><dd><?= e($role) ?></dd></div>
            <div><dt>Open to</dt><dd>Full-time · Contract · Remote</dd></div>
        </dl>
        <div class="cta-row reveal">
            <a href="#contact" class="btn btn-dark magnetic">Hire me <span class="btn-ico"><?= icon('arrow') ?></span></a>
            <?php if ($resume): ?><a href="<?= e(upload_url($resume)) ?>" target="_blank" class="btn btn-ghost magnetic"><?= icon('download') ?> Download CV</a><?php endif; ?>
        </div>
    </div>
</section>

<!-- ============ CONTACT ============ -->
<section class="contact" id="contact">
    <div class="contact-glow" aria-hidden="true"></div>
    <div class="container contact-grid">
        <div>
            <p class="kicker reveal">Contact</p>
            <h2 class="contact-title split"><?= e(setting('cta_title', "Let's work together.")) ?></h2>
            <p class="reveal muted-light">Hiring for an AI / automation, full-stack, SEO or mobile role? Tell me about it. I usually reply within 24 hours.</p>
            <a class="contact-mail reveal" href="mailto:<?= e(setting('email')) ?>"><?= icon('mail') ?> <?= e(setting('email')) ?></a>
            <div class="socials reveal">
                <?php foreach (socials() as $k => $s): ?><a href="<?= e($s['url']) ?>" target="_blank" rel="noopener" aria-label="<?= e($s['label']) ?>"><?= icon($k) ?></a><?php endforeach; ?>
            </div>
        </div>
        <form class="contact-form reveal" id="contactForm" action="<?= e(url('contact.php')) ?>" method="post" novalidate>
            <input type="hidden" name="_csrf" value="<?= e(csrf_token()) ?>">
            <input type="hidden" name="_t" value="<?= time() ?>">
            <div class="hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
            <div class="fg"><input name="name" id="cn" required placeholder=" " maxlength="160"><label for="cn">Your name</label></div>
            <div class="fg"><input name="email" id="ce" type="email" required placeholder=" " maxlength="200"><label for="ce">Email</label></div>
            <div class="fg"><input name="company" id="cc" placeholder=" " maxlength="200"><label for="cc">Company (optional)</label></div>
            <div class="topics" role="radiogroup" aria-label="Topic">
                <?php foreach (['Full-time role', 'Contract / freelance', 'AI automation project', 'Just saying hi'] as $i => $tp): ?>
                    <label><input type="radio" name="topic" value="<?= e($tp) ?>" <?= $i === 0 ? 'checked' : '' ?>><span><?= e($tp) ?></span></label>
                <?php endforeach; ?>
            </div>
            <div class="fg"><textarea name="message" id="cm" required placeholder=" " rows="4" maxlength="5000"></textarea><label for="cm">Tell me about the role or project</label></div>
            <button class="btn btn-accent btn-block magnetic" type="submit">Send message <span class="btn-ico"><?= icon('arrow') ?></span></button>
            <p class="form-status" role="status" aria-live="polite"></p>
        </form>
    </div>
</section>

<?php site_footer();
