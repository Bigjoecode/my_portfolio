<?php
/**
 * Base configuration. Do NOT put real credentials here —
 * create config.local.php (git-ignored) that returns an array overriding any key below.
 */
$config = [
    'db_host'    => '127.0.0.1',
    'db_port'    => 3306,
    'db_name'    => 'portfolio',
    'db_user'    => 'root',
    'db_pass'    => '',
    'base_url'   => '',            // e.g. '' when served at domain root, '/portfolio' for XAMPP subfolder (auto-detected if empty)
    'debug'      => false,
];

if (is_file(__DIR__ . '/config.local.php')) {
    $config = array_merge($config, require __DIR__ . '/config.local.php');
}

return $config;
