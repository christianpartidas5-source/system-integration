<?php
declare(strict_types=1);
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

$user = require_role('student', 'placement_officer');   // RULE 1
$method = $_SERVER['REQUEST_METHOD'];
$id = (int)($_GET['id'] ?? 0);

// RULE 5: students have full CRUD; the placement officer is read-only.
if ($method !== 'GET' && $user['role'] !== 'student') {
    fail('Placement officers can only view companies.', 403);
}

switch ($method) {
    case 'GET':
        [$page, $limit, $offset] = page_params();
        $where = '1=1';
        $args = [];
        $q = trim((string)($_GET['q'] ?? ''));
        if ($q !== '') {
            $where .= ' AND (name LIKE ? OR industry LIKE ? OR location LIKE ?)';
            array_push($args, like($q), like($q), like($q));
        }
        $count = db()->prepare("SELECT COUNT(*) FROM companies WHERE $where");
        $count->execute($args);
        $total = (int)$count->fetchColumn();

        $stmt = db()->prepare("SELECT id, name, industry, location, contact_email FROM companies WHERE $where ORDER BY name LIMIT $limit OFFSET $offset");
        $stmt->execute($args);
        out(['items' => $stmt->fetchAll()] + page_meta($total, $page));

    case 'POST':
        $stmt = db()->prepare('INSERT INTO companies (name, industry, location, contact_email) VALUES (?, ?, ?, ?)');
        $stmt->execute(rule_company_input());
        out(['id' => (int)db()->lastInsertId()], 201);

    case 'PUT':
        if ($id <= 0) {
            fail('Company id is required.', 400);
        }
        $vals = rule_company_input();
        $vals[] = $id;
        $stmt = db()->prepare('UPDATE companies SET name = ?, industry = ?, location = ?, contact_email = ? WHERE id = ?');
        $stmt->execute($vals);
        out(['ok' => true]);

    case 'DELETE':
        if ($id <= 0) {
            fail('Company id is required.', 400);
        }
        rule_company_deletable($id);   // RULE 6
        $stmt = db()->prepare('DELETE FROM companies WHERE id = ?');
        $stmt->execute([$id]);
        out(['ok' => true]);

    default:
        fail('Method not allowed.', 405);
}
