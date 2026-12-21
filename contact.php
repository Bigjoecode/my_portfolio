<?php
declare(strict_types=1);
require __DIR__ . '/includes/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');

function out(bool $ok, string $msg, int $code = 200): never
{
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'message' => $msg]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    out(false, 'Method not allowed', 405);
}
$t = $_POST['_csrf'] ?? '';
if (!is_string($t) || !hash_equals(csrf_token(), $t)) {
    out(false, 'Your session expired. Please refresh the page and try again.', 419);
}
// Honeypot + too-fast submit = bot
if (!empty($_POST['website']) || (time() - (int)($_POST['_t'] ?? 0)) < 3) {
    out(true, 'Thanks! Your message has been sent.');
}

$name    = trim((string)($_POST['name'] ?? ''));
$email   = trim((string)($_POST['email'] ?? ''));
$company = trim((string)($_POST['company'] ?? ''));
$topic   = trim((string)($_POST['topic'] ?? ''));
$message = trim((string)($_POST['message'] ?? ''));

if ($name === '' || mb_strlen($name) > 160) {
    out(false, 'Please enter your name.', 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 200) {
    out(false, 'Please enter a valid email address.', 422);
}
if (mb_strlen($message) < 10 || mb_strlen($message) > 5000) {
    out(false, 'Please write a message (at least 10 characters).', 422);
}

$ip = substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64);
try {
    $recent = (int)q('SELECT COUNT(*) FROM messages WHERE ip = ? AND created_at > (NOW() - INTERVAL 10 MINUTE)', [$ip])->fetchColumn();
    if ($recent >= 3) {
        out(false, 'You have sent several messages already. Please try again in a few minutes.', 429);
    }
    q('INSERT INTO messages (name, email, company, topic, message, ip) VALUES (?,?,?,?,?,?)',
        [$name, $email, mb_substr($company, 0, 200), mb_substr($topic, 0, 120), $message, $ip]);
} catch (Throwable $e) {
    out(false, 'Something went wrong. Please email me directly.', 500);
}

// Optional email notification (works when the server has mail configured)
$to = setting('email');
if (setting('contact_notify', '1') === '1' && filter_var($to, FILTER_VALIDATE_EMAIL) && $to !== 'hello@example.com') {
    $safeName = preg_replace('/[\r\n]+/', ' ', $name);
    $headers = "From: Portfolio <no-reply@" . preg_replace('/[^a-z0-9.\-]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost') . ">\r\n"
        . "Reply-To: " . $email . "\r\nContent-Type: text/plain; charset=utf-8";
    @mail($to, "New portfolio message from $safeName", "From: $name <$email>\nCompany: $company\nTopic: $topic\n\n$message", $headers);
}

out(true, "Thanks {$name}! Your message is in. I'll get back to you soon.");
