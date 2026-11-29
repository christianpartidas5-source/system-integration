<?php
// HELPER (never called directly): database connection, session, JSON output.
declare(strict_types=1);

const DB_HOST = 'localhost';
const DB_NAME = 'aplaylumina';   // use YOUR OWN database name if you share a laptop
const DB_USER = 'root';
const DB_PASS = '';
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
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
    }
    return $pdo;
}

function out($data, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function fail(string $message, int $code = 400): never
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
