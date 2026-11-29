<?php
declare(strict_types=1);
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

// RULES 1, 3, 4: students only, and only through applications they own.
$user = require_role('student');
$uid = (int)$user['id'];
$method = $_SERVER['REQUEST_METHOD'];
$id = (int)($_GET['id'] ?? 0);
$appId = (int)($_GET['application_id'] ?? 0);

switch ($method) {
    case 'GET':
        rule_own_application($appId, $uid);   // RULE 3
        $stmt = db()->prepare('SELECT id, application_id, interview_date, mode, location, result, notes FROM interviews WHERE application_id = ? ORDER BY interview_date');
        $stmt->execute([$appId]);
        out(['items' => $stmt->fetchAll()]);

    case 'POST':
        rule_own_application($appId, $uid);   // RULE 3
        $stmt = db()->prepare('INSERT INTO interviews (application_id, interview_date, mode, location, result, notes) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute(array_merge([$appId], rule_interview_input()));
        out(['id' => (int)db()->lastInsertId()], 201);

    case 'PUT':
        if ($id <= 0) {
            fail('Interview id is required.', 400);
        }
        rule_own_interview($id, $uid);   // RULE 3
        $stmt = db()->prepare('UPDATE interviews SET interview_date = ?, mode = ?, location = ?, result = ?, notes = ? WHERE id = ?');
        $stmt->execute(array_merge(rule_interview_input(), [$id]));
        out(['ok' => true]);

    case 'DELETE':
        if ($id <= 0) {
            fail('Interview id is required.', 400);
        }
        rule_own_interview($id, $uid);   // RULE 3
        $stmt = db()->prepare('DELETE FROM interviews WHERE id = ?');
        $stmt->execute([$id]);
        out(['ok' => true]);

    default:
        fail('Method not allowed.', 405);
}
