<?php
declare(strict_types=1);
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/partials.php';

if (!db_ready()) {
    redirect(url('install.php'));
}

$slug = (string)($_GET['slug'] ?? '');
$p = q('SELECT * FROM projects WHERE slug = ?', [$slug])->fetch();
if (!$p || (!$p['published'] && !is_logged_in())) {
    http_response_code(404);
    site_head('Not found', 'Project not found');
    echo '<body class="page-404"><div class="nf"><h1>404</h1><p>That project does not exist (yet).</p><a class="btn btn-dark" href="' . e(url('')) . '">Back home</a></div></body></html>';
    exit;
}

$cats = project_categories();
$metrics = pairs($p['metrics']);
$tech = csv_list($p['tech']);
$all = q('SELECT id, slug, title FROM projects WHERE published = 1 ORDER BY featured DESC, sort_order ASC, id DESC')->fetchAll();
$idx = array_search($p['id'], array_column($all, 'id'));
$next = $all ? $all[((int)$idx + 1) % count($all)] : null;

// Video embed (YouTube / Loom / Vimeo)
$embed = '';
if ($p['video_url']) {
    if (preg_match('~(?:youtu\.be/|youtube\.com/(?:watch\?v=|embed/|shorts/))([\w-]{11})~', $p['video_url'], $m)) {
        $embed = 'https://www.youtube-nocookie.com/embed/' . $m[1];
    } elseif (preg_match('~loom\.com/(?:share|embed)/([\w]+)~', $p['video_url'], $m)) {
        $embed = 'https://www.loom.com/embed/' . $m[1];
    } elseif (preg_match('~vimeo\.com/(\d+)~', $p['video_url'], $m)) {
        $embed = 'https://player.vimeo.com/video/' . $m[1];
    }
}

$ld = [
    '@context' => 'https://schema.org',
    '@type' => 'CreativeWork',
    'name' => $p['title'],
    'description' => $p['summary'],
    'author' => ['@type' => 'Person', 'name' => setting('full_name')],
    'keywords' => implode(', ', $tech),
];
site_head($p['title'] . ' · Case study · ' . setting('full_name'), (string)$p['summary'], 'project.php?slug=' . rawurlencode($p['slug']), $p['image'] ? upload_url($p['image']) : null, [$ld]);
?>
<body class="case">
<?php site_nav(false); ?>

<header class="case-hero container">
    <a class="back reveal" href="<?= e(url('#work')) ?>">← All work</a>
    <p class="kicker reveal"><?= e($cats[$p['category']] ?? '') ?><?= $p['year'] ? ' · ' . e($p['year']) : '' ?></p>
    <h1 class="case-title split"><?= e($p['title']) ?></h1>
    <p class="case-summary reveal"><?= e($p['summary']) ?></p>
    <dl class="case-facts reveal">
        <?php if ($p['client']): ?><div><dt>Client</dt><dd><?= e($p['client']) ?></dd></div><?php endif; ?>
        <?php if ($p['role']): ?><div><dt>Role</dt><dd><?= e($p['role']) ?></dd></div><?php endif; ?>
        <?php if ($tech): ?><div><dt>Stack</dt><dd><?= e(implode(' · ', array_slice($tech, 0, 6))) ?></dd></div><?php endif; ?>
        <div class="case-links">
            <?php if ($p['live_url']): ?><a class="btn btn-dark" href="<?= e($p['live_url']) ?>" target="_blank" rel="noopener">Live site <?= icon('arrow-ur') ?></a><?php endif; ?>
            <?php if ($p['repo_url']): ?><a class="btn btn-ghost" href="<?= e($p['repo_url']) ?>" target="_blank" rel="noopener"><?= icon('github') ?> Source</a><?php endif; ?>
        </div>
    </dl>
</header>

<div class="case-cover container reveal">
    <?php if ($embed): ?>
        <div class="video"><iframe src="<?= e($embed) ?>" title="<?= e($p['title']) ?> demo" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>
    <?php elseif ($p['image']): ?>
        <img src="<?= e(upload_url($p['image'])) ?>" alt="<?= e($p['title']) ?>">
    <?php else: ?>
        <div class="work-gen big cat-<?= e($p['category']) ?>"><span class="wg-title"><?= e($p['title']) ?></span></div>
    <?php endif; ?>
</div>

<?php if ($metrics): ?>
<section class="container case-metrics">
    <?php foreach ($metrics as $m): ?>
        <div class="reveal"><b><?= e($m['value']) ?></b><span><?= e($m['label']) ?></span></div>
    <?php endforeach; ?>
</section>
<?php endif; ?>

<article class="container case-body">
    <?php foreach (['problem' => 'The challenge', 'solution' => 'What I built', 'results' => 'Results & impact'] as $k => $h): if (!trim((string)$p[$k])) continue; ?>
        <section class="case-block reveal">
            <h2><?= e($h) ?></h2>
            <div class="rich"><?= rich($p[$k]) ?></div>
        </section>
    <?php endforeach; ?>
    <?php if ($tech): ?>
        <section class="case-block reveal">
            <h2>Tools &amp; technologies</h2>
            <ul class="chips light big"><?php foreach ($tech as $t): ?><li><?= e($t) ?></li><?php endforeach; ?></ul>
        </section>
    <?php endif; ?>
</article>

<?php if ($next && $next['id'] !== $p['id']): ?>
<a class="next-project" href="<?= e(url('project.php?slug=' . rawurlencode($next['slug']))) ?>">
    <span class="muted">Next project</span>
    <b><?= e($next['title']) ?> <?= icon('arrow') ?></b>
</a>
<?php endif; ?>

<section class="contact mini">
    <div class="container contact-mini">
        <h2 class="contact-title split">Want results like these?</h2>
        <a class="btn btn-accent magnetic" href="<?= e(url('#contact')) ?>">Let's talk <span class="btn-ico"><?= icon('arrow') ?></span></a>
    </div>
</section>
<?php site_footer();
