<?php
declare(strict_types=1);
require __DIR__ . '/_layout.php';
require_login();

$id = (int)($_GET['id'] ?? 0);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $op = (string)($_POST['op'] ?? '');
    if ($op === 'delete' && $id) {
        q('DELETE FROM messages WHERE id = ?', [$id]);
        flash('Message deleted.');
    } elseif ($op === 'unread' && $id) {
        q('UPDATE messages SET is_read = 0 WHERE id = ?', [$id]);
    } elseif ($op === 'read_all') {
        q('UPDATE messages SET is_read = 1');
    }
    redirect(url('admin/messages.php'));
}

if ($id) {
    $m = q('SELECT * FROM messages WHERE id = ?', [$id])->fetch();
    if (!$m) {
        redirect(url('admin/messages.php'));
    }
    q('UPDATE messages SET is_read = 1 WHERE id = ?', [$id]);
    admin_header('Message', 'messages');
    ?>
    <article class="card message">
        <div class="card-head">
            <div>
                <h2><?= e($m['name']) ?></h2>
                <p class="muted"><?= e($m['email']) ?><?= $m['company'] ? ' · ' . e($m['company']) : '' ?><?= $m['topic'] ? ' · ' . e($m['topic']) : '' ?></p>
            </div>
            <small class="muted"><?= e(date('D, M j Y · H:i', strtotime($m['created_at']))) ?></small>
        </div>
        <div class="message-body"><?= nl2br(e($m['message'])) ?></div>
        <div class="form-actions">
            <a class="btn" href="<?= e(url('admin/messages.php')) ?>">← All messages</a>
            <span class="spacer"></span>
            <form method="post" action="?id=<?= $id ?>"><?= csrf_field() ?><input type="hidden" name="op" value="unread"><button class="btn">Mark unread</button></form>
            <form method="post" action="?id=<?= $id ?>" onsubmit="return confirm('Delete this message?')"><?= csrf_field() ?><input type="hidden" name="op" value="delete"><button class="btn btn-danger">Delete</button></form>
            <a class="btn btn-primary" href="mailto:<?= e($m['email']) ?>?subject=<?= rawurlencode('Re: your message') ?>">Reply by email</a>
        </div>
    </article>
    <?php
    admin_footer();
    exit;
}

$rows = q('SELECT * FROM messages ORDER BY created_at DESC')->fetchAll();
admin_header('Messages', 'messages');
?>
<div class="toolbar">
    <input type="search" placeholder="Filter…" class="filter" data-filter="#list">
    <span class="spacer"></span>
    <form method="post"><?= csrf_field() ?><input type="hidden" name="op" value="read_all"><button class="btn">Mark all read</button></form>
</div>
<?php if (!$rows): ?>
    <div class="card empty"><p>No messages yet. Share your portfolio link and they'll appear here.</p></div>
<?php else: ?>
<div class="card table-wrap">
<table class="table" id="list">
    <thead><tr><th>From</th><th>Company</th><th>Topic</th><th>Message</th><th>Received</th></tr></thead>
    <tbody>
    <?php foreach ($rows as $m): ?>
        <tr class="<?= $m['is_read'] ? '' : 'unread' ?>" onclick="location.href='?id=<?= $m['id'] ?>'">
            <td><b><?= e($m['name']) ?></b><br><small class="muted"><?= e($m['email']) ?></small></td>
            <td><?= e($m['company']) ?></td>
            <td><?= $m['topic'] ? '<span class="pill">' . e($m['topic']) . '</span>' : '' ?></td>
            <td><?= e(mb_strimwidth($m['message'], 0, 80, '…')) ?></td>
            <td><small><?= e(date('M j, H:i', strtotime($m['created_at']))) ?></small></td>
        </tr>
    <?php endforeach; ?>
    </tbody>
</table>
</div>
<?php endif;
admin_footer();
