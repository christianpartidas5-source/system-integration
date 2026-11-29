<?php
declare(strict_types=1);
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

// RULES 1, 2, 4: students only, and every query below is scoped to the logged-in student.
$user = require_role('student');
$uid = (int)$user['id'];
$method = $_SERVER['REQUEST_METHOD'];
$id = (int)($_GET['id'] ?? 0);

switch ($method) {
    case 'GET':
        if ($id > 0) {
            $stmt = db()->prepare(
                'SELECT a.id, a.company_id, a.position, a.status, a.date_applied, a.notes, c.name AS company_name
                 FROM applications a JOIN companies c ON c.id = a.company_id
                 WHERE a.id = ? AND a.user_id = ?'
            );
            $stmt->execute([$id, $uid]);
            out($stmt->fetch() ?: fail('Application not found.', 404));
        }

        [$page, $limit, $offset] = page_params();
        $where = 'a.user_id = ?';
        $args = [$uid];
        $q = trim((string)($_GET['q'] ?? ''));
        if ($q !== '') {
            $where .= ' AND (a.position LIKE ? OR c.name LIKE ?)';
            array_push($args, like($q), like($q));
        }

        // Stage counts follow the search text but not the stage filter, so the stage bar stays readable.
        $cs = db()->prepare("SELECT a.status, COUNT(*) AS n FROM applications a JOIN companies c ON c.id = a.company_id WHERE $where GROUP BY a.status");
        $cs->execute($args);
        $counts = array_fill_keys(STATUSES, 0);
        foreach ($cs->fetchAll() as $row) {
            $counts[$row['status']] = (int)$row['n'];
        }

        $status = (string)($_GET['status'] ?? '');
        if (in_array($status, STATUSES, true)) {
            $where .= ' AND a.status = ?';
            $args[] = $status;
        }

        $ct = db()->prepare("SELECT COUNT(*) FROM applications a JOIN companies c ON c.id = a.company_id WHERE $where");
        $ct->execute($args);
        $total = (int)$ct->fetchColumn();

        $stmt = db()->prepare(
            "SELECT a.id, a.company_id, a.position, a.status, a.date_applied, a.notes, c.name AS company_name,
                    (SELECT COUNT(*) FROM interviews i WHERE i.application_id = a.id) AS interview_count
             FROM applications a JOIN companies c ON c.id = a.company_id
             WHERE $where
             ORDER BY FIELD(a.status, 'applied', 'interview', 'offer', 'rejected'), a.date_applied DESC, a.id DESC
             LIMIT $limit OFFSET $offset"
        );
        $stmt->execute($args);
        out(['items' => $stmt->fetchAll(), 'counts' => $counts] + page_meta($total, $page));

    case 'POST':
        [$companyId, $position, $status, $date, $notes] = rule_application_input();
        $stmt = db()->prepare('INSERT INTO applications (user_id, company_id, position, status, date_applied, notes) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$uid, $companyId, $position, $status, $date, $notes]);
        out(['id' => (int)db()->lastInsertId()], 201);

    case 'PUT':
        if ($id <= 0) {
            fail('Application id is required.', 400);
        }
        rule_own_application($id, $uid);   // RULE 2
        [$companyId, $position, $status, $date, $notes] = rule_application_input();
        $stmt = db()->prepare('UPDATE applications SET company_id = ?, position = ?, status = ?, date_applied = ?, notes = ? WHERE id = ? AND user_id = ?');
        $stmt->execute([$companyId, $position, $status, $date, $notes, $id, $uid]);
        out(['ok' => true]);

    case 'DELETE':
        if ($id <= 0) {
            fail('Application id is required.', 400);
        }
        rule_own_application($id, $uid);   // RULE 2
        $stmt = db()->prepare('DELETE FROM applications WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $uid]);
        out(['ok' => true]);

    default:
        fail('Method not allowed.', 405);
}
