<?php
declare(strict_types=1);
require __DIR__ . '/_layout.php';
require_login();

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'clear_samples') {
    csrf_check();
    foreach (['projects', 'experiences', 'skills', 'services', 'testimonials'] as $t) {
        if (!empty($_POST['t_' . $t])) {
            q("DELETE FROM $t WHERE is_sample = 1");
        }
    }
    flash('Sample content removed.');
    redirect(url('admin/'));
}

$counts = [];
$samples = [];
foreach (['projects', 'experiences', 'skills', 'services', 'testimonials'] as $t) {
    $counts[$t] = (int)q("SELECT COUNT(*) FROM $t")->fetchColumn();
    $samples[$t] = (int)q("SELECT COUNT(*) FROM $t WHERE is_sample = 1")->fetchColumn();
}
$msgs = q('SELECT * FROM messages ORDER BY created_at DESC LIMIT 5')->fetchAll();
$unread = (int)q('SELECT COUNT(*) FROM messages WHERE is_read = 0')->fetchColumn();
$ents = entities();

// Profile completeness checklist
$checks = [
    'Real name set'             => setting('full_name') !== '' && setting('full_name') !== 'Your Name',
    'Profile photo uploaded'    => setting('photo') !== '',
    'Résumé PDF uploaded'       => setting('resume') !== '',
    'Contact email set'         => setting('email') !== '' && setting('email') !== 'hello@example.com',
    'LinkedIn link added'       => setting('social_linkedin') !== '',
    'Real projects added'       => ($counts['projects'] - $samples['projects']) >= 3,
    'Real experience added'     => ($counts['experiences'] - $samples['experiences']) >= 1,
    'At least one testimonial'  => $counts['testimonials'] > 0,
];
$score = (int)round(count(array_filter($checks)) / count($checks) * 100);

admin_header('Dashboard', 'dashboard');
?>
<section class="grid stats">
    <?php foreach (['projects', 'experiences', 'skills', 'testimonials'] as $t): ?>
        <a class="card stat" href="<?= e(url('admin/manage.php?e=' . $t)) ?>">
            <span class="stat-ico"><?= $ents[$t]['icon'] ?></span>
            <b><?= $counts[$t] ?></b>
            <span><?= e($ents[$t]['label']) ?></span>
        </a>
    <?php endforeach; ?>
    <a class="card stat" href="<?= e(url('admin/messages.php')) ?>">
        <span class="stat-ico">✉</span><b><?= $unread ?></b><span>Unread messages</span>
    </a>
</section>

<div class="grid two">
    <section class="card">
        <div class="card-head"><h2>Hire-readiness</h2><span class="pill"><?= $score ?>%</span></div>
        <div class="meter"><i style="width: <?= $score ?>%"></i></div>
        <ul class="checklist">
            <?php foreach ($checks as $label => $ok): ?>
                <li class="<?= $ok ? 'ok' : '' ?>"><?= $ok ? '✓' : '○' ?> <?= e($label) ?></li>
            <?php endforeach; ?>
        </ul>
        <div class="row-gap">
            <a class="btn btn-primary" href="<?= e(url('admin/manage.php?e=projects&action=new')) ?>">+ Add project</a>
            <a class="btn" href="<?= e(url('admin/manage.php?e=experiences&action=new')) ?>">+ Add milestone</a>
            <a class="btn" href="<?= e(url('admin/profile.php')) ?>">Edit profile</a>
        </div>
    </section>

    <section class="card">
        <div class="card-head"><h2>Latest messages</h2><a href="<?= e(url('admin/messages.php')) ?>">View all →</a></div>
        <?php if (!$msgs): ?>
            <p class="muted">No messages yet. When recruiters use your contact form, their messages appear here.</p>
        <?php else: ?>
            <ul class="msg-mini">
                <?php foreach ($msgs as $m): ?>
                    <li class="<?= $m['is_read'] ? '' : 'unread' ?>">
                        <a href="<?= e(url('admin/messages.php?id=' . $m['id'])) ?>">
                            <b><?= e($m['name']) ?></b> <span class="muted"><?= e($m['company'] ?: $m['email']) ?></span>
                            <small><?= e(date('M j, H:i', strtotime($m['created_at']))) ?></small>
                        </a>
                    </li>
                <?php endforeach; ?>
            </ul>
        <?php endif; ?>
    </section>
</div>

<?php if (array_sum($samples) > 0): ?>
<section class="card warn-card">
    <h2>Sample content is still live</h2>
    <p>Your site contains example items so it looks complete. Edit them with your real work, or remove them once yours are in.</p>
    <form method="post" class="row-gap" onsubmit="return confirm('Delete the selected sample items? This cannot be undone.')">
        <?= csrf_field() ?><input type="hidden" name="action" value="clear_samples">
        <?php foreach ($samples as $t => $n): if (!$n) continue; ?>
            <label class="check"><input type="checkbox" name="t_<?= $t ?>" value="1"> <?= e($ents[$t]['label']) ?> (<?= $n ?>)</label>
        <?php endforeach; ?>
        <button class="btn btn-danger">Remove selected samples</button>
    </form>
</section>
<?php endif; ?>
<?php admin_footer();
