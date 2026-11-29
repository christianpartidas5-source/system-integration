<?php
// HELPER (never called directly): who is logged in, and role checks.
declare(strict_types=1);
require_once __DIR__ . '/_db.php';

/** Reads the user from the database using the session id (never trusts anything the client sends). */
function current_user(): ?array
{
    if (empty($_SESSION['uid'])) {
        return null;
    }
    $stmt = db()->prepare('SELECT id, name, email, role, program FROM users WHERE id = ?');
    $stmt->execute([$_SESSION['uid']]);
    return $stmt->fetch() ?: null;
}

/** RULE 1: every endpoint calls this first. 401 = not logged in, 403 = wrong role. */
function require_role(string ...$roles): array
{
    $user = current_user();
    if (!$user) {
        fail('Please log in.', 401);
    }
    if (!in_array($user['role'], $roles, true)) {
        fail('You do not have access to this.', 403);
    }
    return $user;
}
