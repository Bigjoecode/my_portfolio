<?php
declare(strict_types=1);

/* ---------- Output helpers ---------- */

function e(?string $s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function base_url(): string
{
    static $base = null;
    if ($base !== null) {
        return $base;
    }
    $cfg = $GLOBALS['config']['base_url'] ?? '';
    if ($cfg !== '') {
        return $base = rtrim($cfg, '/');
    }
    // Auto-detect: path from document root to APP_ROOT
    $docRoot = isset($_SERVER['DOCUMENT_ROOT']) ? str_replace('\\', '/', realpath($_SERVER['DOCUMENT_ROOT']) ?: '') : '';
    $app = str_replace('\\', '/', APP_ROOT);
    if ($docRoot !== '' && stripos($app, $docRoot) === 0) {
        return $base = rtrim(substr($app, strlen($docRoot)), '/');
    }
    return $base = '';
}

function url(string $path = ''): string
{
    return base_url() . '/' . ltrim($path, '/');
}

function upload_url(?string $file): string
{
    if (!$file) {
        return '';
    }
    if (preg_match('#^https?://#i', $file)) {
        return $file;
    }
    return url('uploads/' . rawurlencode(basename($file)));
}

function asset(string $path): string
{
    $full = APP_ROOT . '/assets/' . ltrim($path, '/');
    $v = is_file($full) ? filemtime($full) : 1;
    return url('assets/' . ltrim($path, '/')) . '?v=' . $v;
}

function redirect(string $to): never
{
    header('Location: ' . $to);
    exit;
}

function slugify(string $s): string
{
    $s = strtolower(trim($s));
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? '';
    return trim($s, '-') ?: 'item';
}

/** Split "a, b, c" into a clean array. */
function csv_list(?string $s): array
{
    if (!$s) {
        return [];
    }
    return array_values(array_filter(array_map('trim', preg_split('/[,\n]/', $s) ?: [])));
}

/** Parse "Label | Value" lines. */
function pairs(?string $s): array
{
    $out = [];
    foreach (preg_split('/\r?\n/', (string)$s) ?: [] as $line) {
        if (trim($line) === '') {
            continue;
        }
        $parts = array_map('trim', explode('|', $line, 2));
        $out[] = ['label' => $parts[0], 'value' => $parts[1] ?? ''];
    }
    return $out;
}

/** Very small, safe markdown-ish renderer: paragraphs, **bold**, *italic*, `code`, links, "- " lists, "## " headings. */
function rich(?string $text): string
{
    $text = str_replace("\r\n", "\n", (string)$text);
    $blocks = preg_split("/\n{2,}/", trim($text)) ?: [];
    $html = '';
    foreach ($blocks as $b) {
        $lines = explode("\n", $b);
        if (preg_match('/^#{2,3}\s+/', $lines[0]) && count($lines) === 1) {
            $html .= '<h3>' . inline(preg_replace('/^#{2,3}\s+/', '', $lines[0])) . '</h3>';
            continue;
        }
        if (count(array_filter($lines, fn($l) => preg_match('/^\s*[-*]\s+/', $l))) === count($lines)) {
            $html .= '<ul>';
            foreach ($lines as $l) {
                $html .= '<li>' . inline(preg_replace('/^\s*[-*]\s+/', '', $l)) . '</li>';
            }
            $html .= '</ul>';
            continue;
        }
        $html .= '<p>' . implode('<br>', array_map('inline', $lines)) . '</p>';
    }
    return $html;
}

function inline(string $s): string
{
    $s = e($s);
    $s = preg_replace('/\*\*(.+?)\*\*/', '<strong>$1</strong>', $s);
    $s = preg_replace('/(?<!\*)\*(?!\*)(.+?)\*/', '<em>$1</em>', $s);
    $s = preg_replace('/`(.+?)`/', '<code>$1</code>', $s);
    $s = preg_replace('/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/', '<a href="$2" target="_blank" rel="noopener">$1</a>', $s);
    return (string)$s;
}

/* ---------- Settings ---------- */

function settings(): array
{
    static $cache = null;
    if ($cache === null) {
        $cache = [];
        try {
            foreach (q('SELECT k, v FROM settings')->fetchAll() as $r) {
                $cache[$r['k']] = $r['v'];
            }
        } catch (Throwable $e) {
            $cache = [];
        }
    }
    return $cache;
}

function setting(string $key, string $default = ''): string
{
    $s = settings();
    return isset($s[$key]) && $s[$key] !== '' ? (string)$s[$key] : $default;
}

function save_setting(string $key, string $value): void
{
    q('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', [$key, $value]);
}

/* ---------- Security ---------- */

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="_csrf" value="' . e(csrf_token()) . '">';
}

function csrf_check(): void
{
    $t = $_POST['_csrf'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($t) || !hash_equals(csrf_token(), $t)) {
        http_response_code(419);
        exit('Session expired. Go back, refresh the page and try again.');
    }
}

function is_logged_in(): bool
{
    return !empty($_SESSION['admin_id']);
}

function require_login(): void
{
    if (!is_logged_in()) {
        redirect(url('admin/login.php'));
    }
    // Idle timeout: 2 hours
    if (time() - ($_SESSION['last_seen'] ?? 0) > 7200) {
        session_unset();
        redirect(url('admin/login.php?expired=1'));
    }
    $_SESSION['last_seen'] = time();
}

function flash(?string $msg = null, string $type = 'ok'): ?array
{
    if ($msg !== null) {
        $_SESSION['flash'] = ['msg' => $msg, 'type' => $type];
        return null;
    }
    $f = $_SESSION['flash'] ?? null;
    unset($_SESSION['flash']);
    return $f;
}

/* ---------- Uploads ---------- */

/**
 * Handle a single file upload. Returns stored filename, null if no file, throws on invalid.
 * $kind: 'image' or 'doc'
 */
function handle_upload(string $field, string $kind = 'image'): ?string
{
    if (empty($_FILES[$field]) || ($_FILES[$field]['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    $f = $_FILES[$field];
    if ($f['error'] !== UPLOAD_ERR_OK) {
        throw new RuntimeException('Upload failed (code ' . $f['error'] . '). The file may be too large.');
    }
    if ($f['size'] > 8 * 1024 * 1024) {
        throw new RuntimeException('File is larger than 8 MB.');
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
    $allowed = $kind === 'image'
        ? ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif', 'image/avif' => 'avif']
        : ['application/pdf' => 'pdf'];
    if (!isset($allowed[$mime])) {
        throw new RuntimeException('Unsupported file type: ' . $mime);
    }
    if (!is_dir(UPLOAD_DIR)) {
        mkdir(UPLOAD_DIR, 0755, true);
    }
    $name = date('Ymd-His') . '-' . bin2hex(random_bytes(4)) . '.' . $allowed[$mime];
    if (!move_uploaded_file($f['tmp_name'], UPLOAD_DIR . '/' . $name)) {
        throw new RuntimeException('Could not save the uploaded file.');
    }
    return $name;
}

function delete_upload(?string $name): void
{
    if ($name && !preg_match('#^https?://#', $name)) {
        $p = UPLOAD_DIR . '/' . basename($name);
        if (is_file($p)) {
            @unlink($p);
        }
    }
}

/* ---------- Domain ---------- */

function project_categories(): array
{
    return [
        'ai-automation' => 'AI & Automation',
        'full-stack'    => 'Full-Stack Web',
        'seo'           => 'SEO & Performance',
        'mobile'        => 'Mobile Apps',
        'software'      => 'Software Engineering',
    ];
}

function socials(): array
{
    $map = [
        'github'   => 'GitHub',
        'linkedin' => 'LinkedIn',
        'x'        => 'X / Twitter',
        'upwork'   => 'Upwork',
        'youtube'  => 'YouTube',
        'dribbble' => 'Dribbble',
    ];
    $out = [];
    foreach ($map as $k => $label) {
        $v = setting('social_' . $k);
        if ($v !== '') {
            $out[$k] = ['label' => $label, 'url' => $v];
        }
    }
    return $out;
}
