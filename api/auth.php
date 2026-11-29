<?php
declare(strict_types=1);
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        if ($action === 'me') {
            out(['user' => current_user()]);
        }
        fail('Unknown action.', 404);

    case 'POST':
        if ($action === 'logout') {
            $_SESSION = [];
            session_destroy();
            out(['ok' => true]);
        }

        if ($action === 'login') {
            $in = body();
            $email = strtolower((string)clean($in['email'] ?? '', 150, true, 'Email'));
            $password = (string)($in['password'] ?? '');

            $stmt = db()->prepare('SELECT id, password_hash FROM users WHERE email = ?');
            $stmt->execute([$email]);
            $row = $stmt->fetch();

            // RULE 10: passwords are checked against the stored hash only.
            if (!$row || !password_verify($password, $row['password_hash'])) {
                fail('Email or password is incorrect.', 401);
            }
            session_regenerate_id(true);
            $_SESSION['uid'] = (int)$row['id'];
            out(['user' => current_user()]);
        }

        // RULE 10: public sign-up always creates a student, never a placement officer.
        if ($action === 'register') {
            $in = body();
            $name = clean($in['name'] ?? '', 100, true, 'Name');
            $email = strtolower((string)clean($in['email'] ?? '', 150, true, 'Email'));
            $program = clean($in['program'] ?? '', 100, true, 'Program');
            $password = (string)($in['password'] ?? '');

            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                fail('Enter a valid email address.', 422);
            }
            if (strlen($password) < 8) {
                fail('Password must be at least 8 characters.', 422);
            }

            $exists = db()->prepare('SELECT id FROM users WHERE email = ?');
            $exists->execute([$email]);
            if ($exists->fetch()) {
                fail('That email is already registered.', 409);
            }

            $ins = db()->prepare("INSERT INTO users (name, email, password_hash, role, program) VALUES (?, ?, ?, 'student', ?)");
            $ins->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT), $program]);

            session_regenerate_id(true);
            $_SESSION['uid'] = (int)db()->lastInsertId();
            out(['user' => current_user()], 201);
        }
        fail('Unknown action.', 404);

    default:
        fail('Method not allowed.', 405);
}
