<?php
declare(strict_types=1);
require __DIR__ . '/_layout.php';
require_login();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $u = q('SELECT * FROM users WHERE id = ?', [$_SESSION['admin_id']])->fetch();
    $cur = (string)($_POST['current'] ?? '');
    $new = (string)($_POST['new'] ?? '');
    $username = trim((string)($_POST['username'] ?? ''));
    if (!$u || !password_verify($cur, $u['password_hash'])) {
        flash('Current password is incorrect.', 'err');
    } elseif (!preg_match('/^[A-Za-z0-9_.-]{3,40}$/', $username)) {
        flash('Username must be 3-40 characters: letters, numbers, dot, dash or underscore.', 'err');
    } elseif ($new !== '' && strlen($new) < 10) {
        flash('New password must be at least 10 characters.', 'err');
    } elseif ($new !== '' && $new !== ($_POST['confirm'] ?? '')) {
        flash('New passwords do not match.', 'err');
    } else {
        q('UPDATE users SET username = ? WHERE id = ?', [$username, $u['id']]);
        if ($new !== '') {
            q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $u['id']]);
            session_regenerate_id(true);
        }
        $_SESSION['admin_user'] = $username;
        flash('Account updated.');
    }
    redirect(url('admin/account.php'));
}

admin_header('Account', 'account');
?>
<form method="post" class="card form narrow">
    <?= csrf_field() ?>
    <label>Username<input name="username" value="<?= e($_SESSION['admin_user'] ?? '') ?>" required></label>
    <label>New password <small class="muted">(leave empty to keep)</small><input type="password" name="new" autocomplete="new-password" minlength="10"></label>
    <label>Confirm new password<input type="password" name="confirm" autocomplete="new-password"></label>
    <hr>
    <label>Current password <em>*</em><input type="password" name="current" required autocomplete="current-password"></label>
    <button class="btn btn-primary">Update account</button>
</form>
<?php admin_footer();
