<?php
// HELPER (never called directly): database connection, session, JSON output.
declare(strict_types=1);

// Database settings come from ONE of these (first one found):
//   1. ../../config.php     -> provided on the server (staging / production)
//   2. api/config.local.php -> your laptop (copy config.local.example.php; git-ignored)
//   3. XAMPP defaults below (database "aplaylumina", see database.sql)
function db_settings(): array
{
    foreach ([__DIR__ . '/../../config.php', __DIR__ . '/config.local.php'] as $file) {
        if (is_file($file)) {
            $c = require $file;
            if (is_array($c)) {
                return $c;
            }
        }
    }
    return ['db_host' => 'localhost', 'db_name' => 'aplaylumina', 'db_user' => 'root', 'db_pass' => ''];
}

const PER_PAGE = 20;

const STATUSES = ['applied', 'interview', 'offer', 'rejected'];
const MODES = ['online', 'onsite', 'phone'];
const RESULTS = ['pending', 'passed', 'failed'];

session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
session_start();

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

set_exception_handler(function (Throwable $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Server error. Please try again.']);
    exit;
});

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $c = db_settings();
        $pdo = new PDO(
            "mysql:host={$c['db_host']};dbname={$c['db_name']};charset=utf8mb4",
            $c['db_user'],
            $c['db_pass'],
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
    }
    return $pdo;
}

function out($data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function fail(string $message, int $code = 400): void
{
    out(['error' => $message], $code);
}

function body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) {
        return [];
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        fail('Invalid request body.', 400);
    }
    return $data;
}
