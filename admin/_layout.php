<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/includes/bootstrap.php';
require_once dirname(__DIR__) . '/includes/entities.php';

if (!db_ready()) {
    redirect(url('install.php'));
}

header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

function admin_header(string $title, string $active = ''): void
{
    $unread = 0;
    try {
        $unread = (int)q('SELECT COUNT(*) FROM messages WHERE is_read = 0')->fetchColumn();
    } catch (Throwable $e) {
    }
    $nav = [
        'dashboard' => ['Dashboard', url('admin/'), '⌂'],
        'profile'   => ['Profile & Site', url('admin/profile.php'), '☺'],
    ];
    foreach (entities() as $key => $ent) {
        $nav[$key] = [$ent['label'], url('admin/manage.php?e=' . $key), $ent['icon']];
    }
    $nav['messages'] = ['Messages' . ($unread ? " <b class=\"badge\">$unread</b>" : ''), url('admin/messages.php'), '✉'];
    $nav['account']  = ['Account', url('admin/account.php'), '⚿'];
    $f = flash();
    ?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= e($title) ?> · Admin</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= asset('admin/admin.css') ?>">
</head>
<body class="admin">
<aside class="side" id="side">
    <a class="side-logo" href="<?= e(url('admin/')) ?>"><span class="star">✦</span> <?= e(setting('brand', 'Portfolio')) ?></a>
    <nav>
        <?php foreach ($nav as $k => [$label, $href, $icon]): ?>
            <a href="<?= e($href) ?>" class="<?= $k === $active ? 'on' : '' ?>"><i><?= $icon ?></i><span><?= $label ?></span></a>
        <?php endforeach; ?>
    </nav>
    <div class="side-foot">
        <a href="<?= e(url('')) ?>" target="_blank">↗ View site</a>
        <form method="post" action="<?= e(url('admin/logout.php')) ?>"><?= csrf_field() ?><button>Log out</button></form>
    </div>
</aside>
<main class="main">
    <header class="top">
        <button class="burger" onclick="document.getElementById('side').classList.toggle('open')" aria-label="Menu">☰</button>
        <h1><?= e($title) ?></h1>
    </header>
    <?php if ($f): ?><div class="alert alert-<?= e($f['type']) ?>"><?= e($f['msg']) ?></div><?php endif; ?>
<?php
}

function admin_footer(): void
{
    ?>
</main>
<script src="<?= asset('admin/admin.js') ?>" defer></script>
</body>
</html>
<?php
}
