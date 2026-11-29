<?php
declare(strict_types=1);
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

// RULES 1 and 4: placement officer only. Returns counts, never notes or individual applications.
require_role('placement_officer');

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        $pdo = db();
        $students = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'student'")->fetchColumn();
        $companies = (int)$pdo->query('SELECT COUNT(*) FROM companies')->fetchColumn();
        $applicants = (int)$pdo->query('SELECT COUNT(DISTINCT user_id) FROM applications')->fetchColumn();
        $withOffers = (int)$pdo->query("SELECT COUNT(DISTINCT user_id) FROM applications WHERE status = 'offer'")->fetchColumn();

        $stages = array_fill_keys(STATUSES, 0);
        foreach ($pdo->query('SELECT status, COUNT(*) AS n FROM applications GROUP BY status') as $row) {
            $stages[$row['status']] = (int)$row['n'];
        }

        $programs = $pdo->query(
            "SELECT COALESCE(u.program, 'Unspecified') AS program,
                    COUNT(DISTINCT u.id) AS students,
                    COUNT(DISTINCT a.user_id) AS applicants,
                    COUNT(DISTINCT CASE WHEN a.status = 'offer' THEN a.user_id END) AS with_offers
             FROM users u LEFT JOIN applications a ON a.user_id = u.id
             WHERE u.role = 'student'
             GROUP BY COALESCE(u.program, 'Unspecified')
             ORDER BY with_offers DESC, program"
        )->fetchAll();

        out([
            'students' => $students,
            'applicants' => $applicants,
            'students_with_offers' => $withOffers,
            'companies' => $companies,
            'applications_by_stage' => $stages,
            'programs' => array_map(fn($p) => [
                'program' => $p['program'],
                'students' => (int)$p['students'],
                'applicants' => (int)$p['applicants'],
                'with_offers' => (int)$p['with_offers'],
            ], $programs),
        ]);

    default:
        fail('Method not allowed.', 405);
}
