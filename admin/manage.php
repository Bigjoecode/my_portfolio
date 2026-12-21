<?php
declare(strict_types=1);
require __DIR__ . '/_layout.php';
require_login();

$all = entities();
$key = (string)($_GET['e'] ?? '');
if (!isset($all[$key])) {
    http_response_code(404);
    exit('Unknown section');
}
$ent = $all[$key];
$fields = $ent['fields'];
$action = (string)($_GET['action'] ?? 'list');
$id = (int)($_GET['id'] ?? 0);
$self = url('admin/manage.php?e=' . $key);

/* ---------- POST: save / delete ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $op = (string)($_POST['op'] ?? 'save');

    if ($op === 'delete') {
        $row = q("SELECT * FROM $key WHERE id = ?", [$id])->fetch();
        if ($row) {
            foreach ($fields as $name => $f) {
                if ($f['type'] === 'image') {
                    delete_upload($row[$name] ?? null);
                }
            }
            q("DELETE FROM $key WHERE id = ?", [$id]);
            flash($ent['single'] . ' deleted.');
        }
        redirect($self);
    }

    $existing = $id ? q("SELECT * FROM $key WHERE id = ?", [$id])->fetch() : null;
    $data = [];
    $errors = [];
    try {
        foreach ($fields as $name => $f) {
            $val = $_POST[$name] ?? null;
            switch ($f['type']) {
                case 'checkbox':
                    $data[$name] = empty($val) ? 0 : 1;
                    break;
                case 'number':
                    $data[$name] = (int)($val ?? 0);
                    break;
                case 'image':
                    $up = handle_upload($name, 'image');
                    if ($up) {
                        delete_upload($existing[$name] ?? null);
                        $data[$name] = $up;
                    } elseif (!empty($_POST[$name . '_remove'])) {
                        delete_upload($existing[$name] ?? null);
                        $data[$name] = null;
                    } elseif (!empty($_POST[$name . '_url'])) {
                        $u = trim((string)$_POST[$name . '_url']);
                        $data[$name] = filter_var($u, FILTER_VALIDATE_URL) ? $u : ($existing[$name] ?? null);
                    }
                    break;
                case 'url':
                    $v = trim((string)$val);
                    if ($v !== '' && !preg_match('#^https?://#i', $v)) {
                        $v = 'https://' . $v;
                    }
                    if ($v !== '' && !filter_var($v, FILTER_VALIDATE_URL)) {
                        $errors[] = $f['label'] . ' is not a valid URL.';
                    }
                    $data[$name] = $v;
                    break;
                case 'select':
                    $v = (string)$val;
                    $data[$name] = isset($f['options'][$v]) ? $v : array_key_first($f['options']);
                    break;
                default:
                    $data[$name] = trim((string)$val);
            }
            if (!empty($f['required']) && ($data[$name] ?? '') === '') {
                $errors[] = $f['label'] . ' is required.';
            }
        }
    } catch (RuntimeException $ex) {
        $errors[] = $ex->getMessage();
    }

    if (isset($fields['slug'])) {
        $data['slug'] = slugify($data['slug'] !== '' ? $data['slug'] : ($data['title'] ?? 'item'));
        $base = $data['slug'];
        $n = 2;
        while (q("SELECT id FROM $key WHERE slug = ? AND id <> ?", [$data['slug'], $id])->fetch()) {
            $data['slug'] = $base . '-' . $n++;
        }
    }
    if (isset($fields['level'])) {
        $data['level'] = max(0, min(100, (int)$data['level']));
    }

    if ($errors) {
        flash(implode(' ', $errors), 'err');
        $_SESSION['old_input'] = $_POST;
        redirect($self . '&action=' . ($id ? 'edit&id=' . $id : 'new'));
    }

    $data['is_sample'] = 0; // anything you've touched is yours
    $cols = array_keys($data);
    if ($existing) {
        $set = implode(', ', array_map(fn($c) => "`$c` = ?", $cols));
        q("UPDATE $key SET $set WHERE id = ?", [...array_values($data), $id]);
        flash($ent['single'] . ' saved.');
    } else {
        $ph = implode(', ', array_fill(0, count($cols), '?'));
        q("INSERT INTO $key (`" . implode('`, `', $cols) . "`) VALUES ($ph)", array_values($data));
        $id = (int)db()->lastInsertId();
        flash($ent['single'] . ' created.');
    }
    redirect(!empty($_POST['save_new']) ? $self . '&action=new' : $self . '&action=edit&id=' . $id);
}

/* ---------- Views ---------- */
if ($action === 'new' || $action === 'edit') {
    $row = $action === 'edit' ? q("SELECT * FROM $key WHERE id = ?", [$id])->fetch() : null;
    if ($action === 'edit' && !$row) {
        redirect($self);
    }
    $old = $_SESSION['old_input'] ?? null;
    unset($_SESSION['old_input']);
    admin_header(($row ? 'Edit ' : 'New ') . strtolower($ent['single']), $key);
    ?>
    <form method="post" enctype="multipart/form-data" class="card form editor" action="<?= e($self . ($row ? '&id=' . $row['id'] : '')) ?>">
        <?= csrf_field() ?>
        <div class="form-grid">
        <?php foreach ($fields as $name => $f):
            $val = $old[$name] ?? ($row[$name] ?? ($f['default'] ?? ''));
            $wide = in_array($f['type'], ['textarea', 'rich', 'image'], true) || in_array($name, ['title', 'summary'], true);
            ?>
            <div class="field <?= $wide ? 'wide' : '' ?> type-<?= $f['type'] ?>">
            <?php if ($f['type'] === 'checkbox'): ?>
                <label class="check"><input type="checkbox" name="<?= $name ?>" value="1" <?= $val ? 'checked' : '' ?>> <?= e($f['label']) ?></label>
            <?php else: ?>
                <label for="f_<?= $name ?>"><?= e($f['label']) ?><?= !empty($f['required']) ? ' <em>*</em>' : '' ?></label>
                <?php if ($f['type'] === 'select'): ?>
                    <select id="f_<?= $name ?>" name="<?= $name ?>">
                        <?php foreach ($f['options'] as $ov => $ol): ?>
                            <option value="<?= e((string)$ov) ?>" <?= (string)$val === (string)$ov ? 'selected' : '' ?>><?= e($ol) ?></option>
                        <?php endforeach; ?>
                    </select>
                <?php elseif ($f['type'] === 'textarea'): ?>
                    <textarea id="f_<?= $name ?>" name="<?= $name ?>" rows="3"><?= e((string)$val) ?></textarea>
                <?php elseif ($f['type'] === 'rich'): ?>
                    <textarea id="f_<?= $name ?>" name="<?= $name ?>" rows="7" class="rich"><?= e((string)$val) ?></textarea>
                <?php elseif ($f['type'] === 'image'): ?>
                    <div class="img-field">
                        <div class="img-prev" data-prev="<?= $name ?>"><?php if (!empty($row[$name])): ?><img src="<?= e(upload_url($row[$name])) ?>" alt=""><?php else: ?><span>No image</span><?php endif; ?></div>
                        <div>
                            <input type="file" id="f_<?= $name ?>" name="<?= $name ?>" accept="image/*" data-preview="<?= $name ?>">
                            <input type="url" name="<?= $name ?>_url" placeholder="…or paste an image URL">
                            <?php if (!empty($row[$name])): ?><label class="check small"><input type="checkbox" name="<?= $name ?>_remove" value="1"> Remove current image</label><?php endif; ?>
                        </div>
                    </div>
                <?php else: ?>
                    <input id="f_<?= $name ?>" name="<?= $name ?>" type="<?= $f['type'] === 'number' ? 'number' : ($f['type'] === 'url' ? 'text' : 'text') ?>" value="<?= e((string)$val) ?>" <?= $f['type'] === 'url' ? 'inputmode="url" placeholder="https://"' : '' ?>>
                <?php endif; ?>
            <?php endif; ?>
            <?php if (!empty($f['help'])): ?><small class="help"><?= $f['help'] ?></small><?php endif; ?>
            <?php if ($f['type'] === 'rich'): ?><small class="help">Supports **bold**, *italic*, [links](https://…) and "- " bullet lists.</small><?php endif; ?>
            </div>
        <?php endforeach; ?>
        </div>
        <div class="form-actions">
            <a class="btn" href="<?= e($self) ?>">← Back</a>
            <span class="spacer"></span>
            <?php if ($key === 'projects' && $row): ?><a class="btn" target="_blank" href="<?= e(url('project.php?slug=' . $row['slug'])) ?>">Preview ↗</a><?php endif; ?>
            <button class="btn" name="save_new" value="1">Save & add another</button>
            <button class="btn btn-primary">Save</button>
        </div>
    </form>
    <?php if ($row): ?>
        <form method="post" action="<?= e($self . '&id=' . $row['id']) ?>" onsubmit="return confirm('Delete this item permanently?')" class="danger-zone">
            <?= csrf_field() ?><input type="hidden" name="op" value="delete">
            <button class="btn btn-danger">Delete <?= e(strtolower($ent['single'])) ?></button>
        </form>
    <?php endif;
    admin_footer();
    exit;
}

// List view
$rows = q("SELECT * FROM $key ORDER BY {$ent['order']}")->fetchAll();
admin_header($ent['label'], $key);
?>
<div class="toolbar">
    <input type="search" placeholder="Filter…" class="filter" data-filter="#list">
    <span class="spacer"></span>
    <a class="btn btn-primary" href="<?= e($self . '&action=new') ?>">+ New <?= e(strtolower($ent['single'])) ?></a>
</div>
<?php if (!$rows): ?>
    <div class="card empty"><p>Nothing here yet.</p><a class="btn btn-primary" href="<?= e($self . '&action=new') ?>">Add the first one</a></div>
<?php else: ?>
<div class="card table-wrap">
<table class="table" id="list">
    <thead><tr>
        <?php foreach ($ent['list'] as $c): ?><th><?= e($fields[$c]['label'] ?? ucfirst($c)) ?></th><?php endforeach; ?>
        <th></th>
    </tr></thead>
    <tbody>
    <?php foreach ($rows as $r): ?>
        <tr onclick="if(event.target.tagName!=='A')location.href='<?= e($self . '&action=edit&id=' . $r['id']) ?>'">
            <?php foreach ($ent['list'] as $c):
                $f = $fields[$c] ?? ['type' => 'text'];
                $v = $r[$c] ?? '';
                ?>
                <td class="col-<?= e($c) ?>">
                    <?php if ($f['type'] === 'image'): ?>
                        <?= $v ? '<img class="thumb" src="' . e(upload_url($v)) . '" alt="">' : '<span class="thumb ph"></span>' ?>
                    <?php elseif ($f['type'] === 'checkbox'): ?>
                        <?= $v ? '<span class="pill pill-ok">Yes</span>' : '<span class="pill">No</span>' ?>
                    <?php elseif ($f['type'] === 'select'): ?>
                        <span class="pill"><?= e($f['options'][$v] ?? $v) ?></span>
                    <?php elseif ($c === 'level'): ?>
                        <div class="meter sm"><i style="width:<?= (int)$v ?>%"></i></div>
                    <?php else: ?>
                        <?= e(mb_strimwidth((string)$v, 0, 70, '…')) ?>
                        <?php if ($c === $ent['list'][array_key_first($ent['list'])] || $c === 'title' || $c === 'name'): ?>
                            <?= !empty($r['is_sample']) ? '<span class="pill pill-warn">sample</span>' : '' ?>
                        <?php endif; ?>
                    <?php endif; ?>
                </td>
            <?php endforeach; ?>
            <td class="right"><a class="btn btn-sm" href="<?= e($self . '&action=edit&id=' . $r['id']) ?>">Edit</a></td>
        </tr>
    <?php endforeach; ?>
    </tbody>
</table>
</div>
<?php endif;
admin_footer();
