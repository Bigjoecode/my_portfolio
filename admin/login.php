<?php
declare(strict_types=1);
require __DIR__ . '/_layout.php';

if (is_logged_in()) {
    redirect(url('admin/'));
}

$error = '';
$ip = substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    q('DELETE FROM login_attempts WHERE attempted_at < (NOW() - INTERVAL 1 DAY)');
    $recent = (int)q('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND attempted_at > (NOW() - INTERVAL 15 MINUTE)', [$ip])->fetchColumn();
    if ($recent >= 5) {
        $error = 'Too many attempts. Please wait 15 minutes and try again.';
    } else {
        $user = q('SELECT * FROM users WHERE username = ?', [trim((string)($_POST['username'] ?? ''))])->fetch();
        if ($user && password_verify((string)($_POST['password'] ?? ''), $user['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['admin_id'] = (int)$user['id'];
            $_SESSION['admin_user'] = $user['username'];
            $_SESSION['last_seen'] = time();
            q('UPDATE users SET last_login = NOW() WHERE id = ?', [$user['id']]);
            q('DELETE FROM login_attempts WHERE ip = ?', [$ip]);
            if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
                q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash((string)$_POST['password'], PASSWORD_DEFAULT), $user['id']]);
            }
            redirect(url('admin/'));
        }
        q('INSERT INTO login_attempts (ip) VALUES (?)', [$ip]);
        $error = 'Wrong username or password.';
    }
}
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Admin login</title>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= asset('admin/admin.css') ?>">
</head>
<body class="auth-page">
<form class="auth-card form" method="post">
    <div class="auth-logo"><span class="star">✦</span> <?= e(setting('brand', 'Portfolio')) ?></div>
    <h1>Welcome back</h1>
    <?php if (isset($_GET['expired'])): ?><div class="alert alert-warn">Your session expired. Please log in again.</div><?php endif; ?>
    <?php if ($error): ?><div class="alert alert-err"><?= e($error) ?></div><?php endif; ?>
    <?= csrf_field() ?>
    <label>Username<input name="username" required autofocus autocomplete="username"></label>
    <label>Password<input type="password" name="password" required autocomplete="current-password"></label>
    <button class="btn btn-primary btn-block">Log in</button>
    <a class="muted small center" href="<?= e(url('')) ?>">← Back to site</a>
</form>
</body>
</html>
