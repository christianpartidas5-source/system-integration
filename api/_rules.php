<?php
// HELPER (never called directly): validation and business rules shared by the endpoints.
declare(strict_types=1);
require_once __DIR__ . '/_db.php';

function clean(mixed $v, int $max, bool $required = false, string $label = 'Field'): ?string
{
    $v = is_string($v) ? trim($v) : '';
    if ($v === '') {
        if ($required) {
            fail("$label is required.", 422);
        }
        return null;
    }
    if (mb_strlen($v) > $max) {
        fail("$label must be $max characters or fewer.", 422);
    }
    return $v;
}

function like(string $q): string
{
    return '%' . addcslashes($q, '%_\\') . '%';
}

/** RULE 11: lists are paginated, 20 per page. */
function page_params(): array
{
    $page = max(1, (int)($_GET['page'] ?? 1));
    return [$page, PER_PAGE, ($page - 1) * PER_PAGE];
}

function page_meta(int $total, int $page): array
{
    return ['total' => $total, 'page' => $page, 'per_page' => PER_PAGE, 'pages' => max(1, (int)ceil($total / PER_PAGE))];
}

/** RULE 5: company fields are validated before any insert/update. */
function rule_company_input(): array
{
    $in = body();
    $email = clean($in['contact_email'] ?? '', 150, false, 'Contact email');
    if ($email !== null && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        fail('Enter a valid contact email.', 422);
    }
    return [
        clean($in['name'] ?? '', 150, true, 'Company name'),
        clean($in['industry'] ?? '', 100, false, 'Industry'),
        clean($in['location'] ?? '', 150, false, 'Location'),
        $email,
    ];
}

/** RULE 6: a company that has applications cannot be deleted (409). */
function rule_company_deletable(int $companyId): void
{
    $stmt = db()->prepare('SELECT COUNT(*) FROM applications WHERE company_id = ?');
    $stmt->execute([$companyId]);
    if ((int)$stmt->fetchColumn() > 0) {
        fail('This company has applications and cannot be deleted.', 409);
    }
}

/** RULES 7 and 8: status must be one of the four stages; company, position and date must be valid. */
function rule_application_input(): array
{
    $in = body();
    $position = clean($in['position'] ?? '', 150, true, 'Position');

    $status = (string)($in['status'] ?? 'applied');
    if (!in_array($status, STATUSES, true)) {
        fail('Stage must be applied, interview, offer or rejected.', 422);
    }

    $companyId = (int)($in['company_id'] ?? 0);
    $c = db()->prepare('SELECT id FROM companies WHERE id = ?');
    $c->execute([$companyId]);
    if (!$c->fetch()) {
        fail('Choose an existing company.', 422);
    }

    $date = (string)($in['date_applied'] ?? '');
    $d = DateTime::createFromFormat('Y-m-d', $date);
    if (!$d || $d->format('Y-m-d') !== $date) {
        fail('Enter a valid date applied (YYYY-MM-DD).', 422);
    }

    return [$companyId, $position, $status, $date, clean($in['notes'] ?? '', 2000, false, 'Notes')];
}

/** RULE 2: returns the application only if it belongs to this student, otherwise 404. */
function rule_own_application(int $id, int $uid): array
{
    $stmt = db()->prepare('SELECT * FROM applications WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $uid]);
    return $stmt->fetch() ?: fail('Application not found.', 404);
}

/** RULE 3: an interview is only reachable through an application the student owns. */
function rule_own_interview(int $id, int $uid): void
{
    $stmt = db()->prepare('SELECT i.id FROM interviews i JOIN applications a ON a.id = i.application_id WHERE i.id = ? AND a.user_id = ?');
    $stmt->execute([$id, $uid]);
    if (!$stmt->fetch()) {
        fail('Interview not found.', 404);
    }
}

/** RULE 9: interview date, mode and result must be valid. */
function rule_interview_input(): array
{
    $in = body();
    $ts = strtotime(str_replace('T', ' ', (string)($in['interview_date'] ?? '')));
    if (!$ts) {
        fail('Enter a valid interview date and time.', 422);
    }
    $mode = (string)($in['mode'] ?? 'online');
    $result = (string)($in['result'] ?? 'pending');
    if (!in_array($mode, MODES, true)) {
        fail('Mode must be online, onsite or phone.', 422);
    }
    if (!in_array($result, RESULTS, true)) {
        fail('Result must be pending, passed or failed.', 422);
    }
    return [
        date('Y-m-d H:i:s', $ts),
        $mode,
        clean($in['location'] ?? '', 150, false, 'Location'),
        $result,
        clean($in['notes'] ?? '', 2000, false, 'Notes'),
    ];
}
