<?php
declare(strict_types=1);
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/schema.php';

$c = $GLOBALS['config'];
$errors = [];
$done = false;

// Already installed? Lock the installer.
$installed = false;
try {
    $installed = db_ready() && (int)q('SELECT COUNT(*) FROM users')->fetchColumn() > 0;
} catch (Throwable $e) {
    $installed = false;
}

if (!$installed && $_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $user = trim((string)($_POST['username'] ?? ''));
    $pass = (string)($_POST['password'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_.-]{3,40}$/', $user)) {
        $errors[] = 'Username must be 3-40 characters: letters, numbers, dot, dash or underscore.';
    }
    if (strlen($pass) < 10) {
        $errors[] = 'Password must be at least 10 characters.';
    }
    if (!$errors) {
        try {
            // Create the database if missing
            $pdo = new PDO(sprintf('mysql:host=%s;port=%d;charset=utf8mb4', $c['db_host'], $c['db_port']), $c['db_user'], $c['db_pass'],
                [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
            $pdo->exec('CREATE DATABASE IF NOT EXISTS `' . str_replace('`', '', $c['db_name']) . '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');

            foreach (schema_sql() as $sql) {
                db()->exec($sql);
            }
            foreach (default_settings() as $k => $v) {
                q('INSERT IGNORE INTO settings (k, v) VALUES (?, ?)', [$k, $v]);
            }
            if (!empty($_POST['full_name'])) {
                save_setting('full_name', trim((string)$_POST['full_name']));
            }
            if (!empty($_POST['seed']) && (int)q('SELECT COUNT(*) FROM projects')->fetchColumn() === 0) {
                seed_content();
            }
            q('INSERT INTO users (username, password_hash) VALUES (?, ?)', [$user, password_hash($pass, PASSWORD_DEFAULT)]);
            if (!is_dir(UPLOAD_DIR)) {
                mkdir(UPLOAD_DIR, 0755, true);
            }
            $done = true;
        } catch (Throwable $e) {
            $errors[] = 'Database error: ' . $e->getMessage() . ' (check the credentials in config.php / config.local.php and that MySQL is running).';
        }
    }
}
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Install · Portfolio</title>
<link rel="stylesheet" href="<?= asset('admin/admin.css') ?>">
</head>
<body class="auth-page">
<div class="auth-card">
    <div class="auth-logo"><span class="star">✦</span> Portfolio setup</div>
    <?php if ($installed && !$done): ?>
        <p>The site is already installed. For security, the installer is locked.</p>
        <a class="btn btn-primary" href="<?= e(url('admin/login.php')) ?>">Go to admin login</a>
    <?php elseif ($done): ?>
        <h1>You're all set 🎉</h1>
        <p>Database created and your admin account is ready.</p>
        <p class="muted">Tip: on a live server, delete <code>install.php</code> or leave it as is. It stays locked once an admin exists.</p>
        <div class="row-gap">
            <a class="btn btn-primary" href="<?= e(url('admin/login.php')) ?>">Log in to admin</a>
            <a class="btn" href="<?= e(url('')) ?>">View site</a>
        </div>
    <?php else: ?>
        <h1>Create your admin</h1>
        <p class="muted">Database: <code><?= e($c['db_user']) ?>@<?= e($c['db_host']) ?>/<?= e($c['db_name']) ?></code></p>
        <?php foreach ($errors as $er): ?><div class="alert alert-err"><?= e($er) ?></div><?php endforeach; ?>
        <form method="post" class="form">
            <?= csrf_field() ?>
            <label>Your full name<input name="full_name" value="<?= e($_POST['full_name'] ?? '') ?>" placeholder="Shown on the site"></label>
            <label>Admin username<input name="username" required value="<?= e($_POST['username'] ?? 'admin') ?>"></label>
            <label>Admin password<input type="password" name="password" required minlength="10" autocomplete="new-password"></label>
            <label class="check"><input type="checkbox" name="seed" value="1" checked> Load sample content (expertise areas, example projects, skills) to edit</label>
            <button class="btn btn-primary btn-block">Install</button>
        </form>
    <?php endif; ?>
</div>
</body>
</html>
