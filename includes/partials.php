<?php
declare(strict_types=1);

function icon(string $name): string
{
    $p = [
        'bolt'  => '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
        'brain' => '<path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h1V3H9zM15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h-1V3h1z"/>',
        'code'  => '<path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
        'chart' => '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-7"/>',
        'phone' => '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
        'cube'  => '<path d="m12 2 9 5v10l-9 5-9-5V7z"/><path d="m3 7 9 5 9-5M12 12v10"/>',
        'flow'  => '<rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/><rect x="15" y="3" width="6" height="6" rx="1.5"/><path d="M9 6h6M18 9v6"/>',
        'spark' => '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3.5 3.5M15.5 15.5 19 19M5 19l3.5-3.5M15.5 8.5 19 5"/>',
        'arrow' => '<path d="M5 12h14M13 6l6 6-6 6"/>',
        'arrow-ur' => '<path d="M7 17 17 7M8 7h9v9"/>',
        'github' => '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3.1-.3 6.4-1.5 6.4-7A5.4 5.4 0 0 0 20 4.8 5 5 0 0 0 19.9 1S18.7.7 16 2.5a13.4 13.4 0 0 0-7 0C6.3.7 5.1 1 5.1 1A5 5 0 0 0 5 4.8a5.4 5.4 0 0 0-1.5 3.7c0 5.4 3.3 6.6 6.4 7a3.4 3.4 0 0 0-.9 2.6V22"/>',
        'linkedin' => '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/>',
        'x' => '<path d="M4 4l16 16M20 4 4 20"/>',
        'upwork' => '<path d="M3 6v6a4 4 0 0 0 8 0V6M11 12c1.5 4 3 6 6 6a4 4 0 0 0 0-8c-3 0-4 3-5 6l-1 6"/>',
        'youtube' => '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
        'dribbble' => '<circle cx="12" cy="12" r="10"/><path d="M8.6 2.7C13 8 15 14 15.5 21.4M2 12c5 0 12-1 17.5-5.5M5 19.5C9 14 15 12.5 22 13.5"/>',
        'mail' => '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m2 7 10 6 10-6"/>',
        'download' => '<path d="M12 3v12M6 11l6 6 6-6M4 21h16"/>',
        'play' => '<path d="m7 4 13 8-13 8z"/>',
    ];
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' . ($p[$name] ?? $p['spark']) . '</svg>';
}

function site_head(string $title, string $description, string $canonicalPath = '', ?string $image = null, array $jsonLd = []): void
{
    $accent = setting('accent', '#1e3a8a');
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $canonical = $scheme . '://' . $host . url($canonicalPath);
    $og = $image ? (preg_match('#^https?://#', $image) ? $image : $scheme . '://' . $host . $image) : '';
    ?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($title) ?></title>
<meta name="description" content="<?= e($description) ?>">
<link rel="canonical" href="<?= e($canonical) ?>">
<meta name="theme-color" content="#e9e9e7">
<meta property="og:type" content="website">
<meta property="og:title" content="<?= e($title) ?>">
<meta property="og:description" content="<?= e($description) ?>">
<meta property="og:url" content="<?= e($canonical) ?>">
<?php if ($og): ?><meta property="og:image" content="<?= e($og) ?>"><meta name="twitter:image" content="<?= e($og) ?>"><?php endif; ?>
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,<?= rawurlencode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0a1530"/><path d="M16 5c1 6 5 10 11 11-6 1-10 5-11 11-1-6-5-10-11-11 6-1 10-5 11-11z" fill="#8ab4ff"/></svg>') ?>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<script>document.documentElement.classList.add("js")</script>
<link rel="stylesheet" href="<?= asset('css/style.css') ?>">
<style>:root{--accent:<?= e($accent) ?>}</style>
<?php foreach ($jsonLd as $ld): ?>
<script type="application/ld+json"><?= json_encode($ld, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) ?></script>
<?php endforeach; ?>
</head>
<?php
}

function site_nav(bool $home = true): void
{
    $prefix = $home ? '' : url('') . '';
    $links = ['Work' => '#work', 'Expertise' => '#expertise', 'Experience' => '#experience', 'About' => '#about', 'Contact' => '#contact'];
    $tz = setting('timezone', 'UTC');
    ?>
<header class="nav" id="nav">
    <a class="logo" href="<?= e(url('')) ?>" aria-label="Home"><span class="logo-star">✦</span><?= e(setting('brand', 'Portfolio')) ?></a>
    <nav class="nav-links" aria-label="Primary">
        <?php foreach ($links as $l => $h): ?><a href="<?= e($prefix . $h) ?>"><?= e($l) ?></a><?php endforeach; ?>
    </nav>
    <div class="nav-right">
        <div class="pill-glass time-pill" data-tz="<?= e($tz) ?>">
            <span class="muted">Local time</span> <b class="js-time">--:--</b> <span class="dot">·</span> <b class="js-date"></b>
        </div>
        <button class="pill-glass menu-btn" id="menuBtn" aria-expanded="false" aria-controls="overlay"><span class="burger"><i></i><i></i></span> MENU</button>
    </div>
</header>
<div class="overlay" id="overlay" aria-hidden="true">
    <div class="overlay-inner">
        <nav>
            <?php $i = 1; foreach ($links as $l => $h): ?>
                <a href="<?= e($prefix . $h) ?>" data-close><small>0<?= $i++ ?></small><?= e($l) ?></a>
            <?php endforeach; ?>
        </nav>
        <div class="overlay-side">
            <p class="muted">Get in touch</p>
            <a class="big-link" href="mailto:<?= e(setting('email')) ?>"><?= e(setting('email')) ?></a>
            <div class="socials">
                <?php foreach (socials() as $k => $s): ?><a href="<?= e($s['url']) ?>" target="_blank" rel="noopener" aria-label="<?= e($s['label']) ?>"><?= icon($k) ?></a><?php endforeach; ?>
            </div>
            <?php if (setting('resume')): ?><a class="btn btn-light" href="<?= e(upload_url(setting('resume'))) ?>" target="_blank"><?= icon('download') ?> Download CV</a><?php endif; ?>
        </div>
    </div>
</div>
<?php
}

function site_footer(): void
{
    ?>
<footer class="footer">
    <div class="container footer-top">
        <div>
            <a class="logo" href="<?= e(url('')) ?>"><span class="logo-star">✦</span><?= e(setting('brand', 'Portfolio')) ?></a>
            <p class="muted"><?= e(setting('role_line')) ?></p>
        </div>
        <div class="socials">
            <?php foreach (socials() as $k => $s): ?><a href="<?= e($s['url']) ?>" target="_blank" rel="noopener" aria-label="<?= e($s['label']) ?>"><?= icon($k) ?></a><?php endforeach; ?>
        </div>
    </div>
    <div class="footer-word" aria-hidden="true" style="--n:<?= max(4, mb_strlen(setting('brand', 'Portfolio'))) ?>"><?= e(setting('brand', 'Portfolio')) ?></div>
    <div class="container footer-bottom">
        <span>© <?= date('Y') ?> <?= e(setting('full_name')) ?>. Built from scratch, no page builder.</span>
        <a href="#top" class="muted">Back to top ↑</a>
    </div>
</footer>
<div class="cursor" aria-hidden="true"></div>
<script src="<?= asset('js/main.js') ?>" defer></script>
</body>
</html>
<?php
}
