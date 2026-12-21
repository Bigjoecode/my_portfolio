<?php
declare(strict_types=1);
require __DIR__ . '/_layout.php';
require_login();

$groups = [
    'Identity' => [
        'full_name'   => ['Full name', 'text'],
        'brand'       => ['Brand / logo text', 'text', 'Shown in the nav and as the giant watermark.'],
        'role_line'   => ['Role line', 'text', 'e.g. AI Automation Engineer · Full-Stack Developer'],
        'location'    => ['Location', 'text'],
        'timezone'    => ['Time zone', 'tz', 'Used for the live "Local time" pill.'],
        'availability'=> ['Availability badge', 'text', 'e.g. Available for hire. Leave empty to hide.'],
    ],
    'Hero' => [
        'eyebrow'     => ['Eyebrow', 'text'],
        'headline'    => ['Headline', 'text', 'Keep it bold and short (6-9 words).'],
        'intro'       => ['Intro paragraph', 'textarea'],
        'rating_text' => ['Proof line (next to stars)', 'text', 'e.g. 40+ projects shipped'],
        'hero_cards'  => ['Hero rotating card', 'textarea', 'One per line: <code>LABEL | Sentence</code>'],
        'trusted_by'  => ['Tools strip', 'textarea', 'Comma separated tools / platforms / clients'],
    ],
    'Proof numbers' => [
        'stat_1_value' => ['Stat 1 value', 'text'], 'stat_1_label' => ['Stat 1 label', 'text'],
        'stat_2_value' => ['Stat 2 value', 'text'], 'stat_2_label' => ['Stat 2 label', 'text'],
        'stat_3_value' => ['Stat 3 value', 'text'], 'stat_3_label' => ['Stat 3 label', 'text'],
        'stat_4_value' => ['Stat 4 value', 'text'], 'stat_4_label' => ['Stat 4 label', 'text'],
    ],
    'About' => [
        'about'       => ['About me', 'rich', 'Supports **bold**, *italic*, links and "- " lists.'],
        'cta_title'   => ['Contact headline', 'text'],
    ],
    'Contact & social' => [
        'email'           => ['Public email', 'text'],
        'phone'           => ['Phone (optional)', 'text'],
        'social_linkedin' => ['LinkedIn URL', 'text'],
        'social_github'   => ['GitHub URL', 'text'],
        'social_x'        => ['X / Twitter URL', 'text'],
        'social_upwork'   => ['Upwork URL', 'text'],
        'social_youtube'  => ['YouTube URL', 'text'],
        'social_dribbble' => ['Dribbble URL', 'text'],
    ],
    'SEO & look' => [
        'seo_title'       => ['SEO title', 'text', 'Defaults to "Name · Role line".'],
        'seo_description' => ['Meta description', 'textarea', '150-160 characters works best.'],
        'accent'          => ['Accent colour', 'color'],
    ],
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    try {
        foreach ($groups as $fields) {
            foreach ($fields as $k => $def) {
                if (!array_key_exists($k, $_POST)) {
                    continue;
                }
                $v = trim((string)$_POST[$k]);
                if (str_starts_with($k, 'social_') && $v !== '' && !preg_match('#^https?://#i', $v)) {
                    $v = 'https://' . $v;
                }
                if ($def[1] === 'tz' && !in_array($v, timezone_identifiers_list(), true)) {
                    $v = 'UTC';
                }
                if ($def[1] === 'color' && !preg_match('/^#[0-9a-f]{6}$/i', $v)) {
                    $v = '#1e3a8a';
                }
                save_setting($k, $v);
            }
        }
        if ($p = handle_upload('photo', 'image')) {
            delete_upload(setting('photo'));
            save_setting('photo', $p);
        } elseif (!empty($_POST['photo_remove'])) {
            delete_upload(setting('photo'));
            save_setting('photo', '');
        }
        if ($r = handle_upload('resume', 'doc')) {
            delete_upload(setting('resume'));
            save_setting('resume', $r);
        } elseif (!empty($_POST['resume_remove'])) {
            delete_upload(setting('resume'));
            save_setting('resume', '');
        }
        flash('Profile saved.');
    } catch (RuntimeException $ex) {
        flash($ex->getMessage(), 'err');
    }
    redirect(url('admin/profile.php'));
}

$s = settings();
admin_header('Profile & Site', 'profile');
?>
<form method="post" enctype="multipart/form-data" class="form">
    <?= csrf_field() ?>
    <section class="card">
        <div class="card-head"><h2>Photo & résumé</h2></div>
        <div class="grid two">
            <div class="img-field">
                <div class="img-prev portrait" data-prev="photo"><?php if (!empty($s['photo'])): ?><img src="<?= e(upload_url($s['photo'])) ?>" alt=""><?php else: ?><span>No photo</span><?php endif; ?></div>
                <div>
                    <label>Portrait photo</label>
                    <input type="file" name="photo" accept="image/*" data-preview="photo">
                    <small class="help">Best: a tall cut-out (transparent PNG/WebP), about 1200×1500px. It's placed in the centre of the hero.</small>
                    <?php if (!empty($s['photo'])): ?><label class="check small"><input type="checkbox" name="photo_remove" value="1"> Remove photo</label><?php endif; ?>
                </div>
            </div>
            <div>
                <label>Résumé / CV (PDF)</label>
                <input type="file" name="resume" accept="application/pdf">
                <?php if (!empty($s['resume'])): ?>
                    <p class="small"><a target="_blank" href="<?= e(upload_url($s['resume'])) ?>">Current résumé ↗</a></p>
                    <label class="check small"><input type="checkbox" name="resume_remove" value="1"> Remove résumé</label>
                <?php endif; ?>
                <small class="help">Adds a "Download CV" button across the site.</small>
            </div>
        </div>
    </section>

    <?php foreach ($groups as $g => $fields): ?>
    <section class="card">
        <div class="card-head"><h2><?= e($g) ?></h2></div>
        <div class="form-grid">
        <?php foreach ($fields as $k => $def):
            [$label, $type] = $def;
            $help = $def[2] ?? '';
            $v = (string)($s[$k] ?? '');
            ?>
            <div class="field <?= in_array($type, ['textarea', 'rich'], true) || $k === 'headline' ? 'wide' : '' ?>">
                <label for="s_<?= $k ?>"><?= e($label) ?></label>
                <?php if ($type === 'textarea'): ?>
                    <textarea id="s_<?= $k ?>" name="<?= $k ?>" rows="3"><?= e($v) ?></textarea>
                <?php elseif ($type === 'rich'): ?>
                    <textarea id="s_<?= $k ?>" name="<?= $k ?>" rows="8"><?= e($v) ?></textarea>
                <?php elseif ($type === 'tz'): ?>
                    <select id="s_<?= $k ?>" name="<?= $k ?>">
                        <?php foreach (timezone_identifiers_list() as $tz): ?><option <?= $tz === $v ? 'selected' : '' ?>><?= e($tz) ?></option><?php endforeach; ?>
                    </select>
                <?php elseif ($type === 'color'): ?>
                    <input type="color" id="s_<?= $k ?>" name="<?= $k ?>" value="<?= e($v ?: '#1e3a8a') ?>">
                <?php else: ?>
                    <input id="s_<?= $k ?>" name="<?= $k ?>" value="<?= e($v) ?>">
                <?php endif; ?>
                <?php if ($help): ?><small class="help"><?= $help ?></small><?php endif; ?>
            </div>
        <?php endforeach; ?>
        </div>
    </section>
    <?php endforeach; ?>

    <div class="form-actions sticky">
        <a class="btn" href="<?= e(url('')) ?>" target="_blank">View site ↗</a>
        <span class="spacer"></span>
        <button class="btn btn-primary">Save profile</button>
    </div>
</form>
<?php admin_footer();
