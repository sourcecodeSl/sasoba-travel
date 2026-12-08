<?php
declare(strict_types=1);

/**
 * Tour bookings and their client agreements.
 * The admin creates a booking; the guest opens /agreement/<token> on their phone, reads it and signs.
 * Once signed, the agreement is frozen: its content hash, the signature, time and IP are stored.
 */

const BOOKING_STATUSES = ['draft', 'sent', 'signed', 'cancelled'];
const BOOKING_CURRENCIES = ['USD', 'EUR', 'GBP', 'AUD', 'LKR', 'INR'];
const SIGNATURE_MAX_BYTES = 400000;

function money($v): float
{
    return round(max(0, (float) $v), 2);
}

function clean_date($v): ?string
{
    $s = trim((string) ($v ?? ''));
    return preg_match('/^\d{4}-\d{2}-\d{2}$/', $s) && strtotime($s) ? $s : null;
}

/** Room lines: [{type, count, nights, rate}] where rate is per room per night. */
function clean_rooms($list): array
{
    $out = [];
    foreach (is_array($list) ? array_slice($list, 0, 20) : [] as $r) {
        if (!is_array($r) || str_clean($r['type'] ?? '', 120) === '') {
            continue;
        }
        $out[] = [
            'type' => str_clean($r['type'], 120),
            'count' => max(1, min(99, (int) ($r['count'] ?? 1))),
            'nights' => max(1, min(365, (int) ($r['nights'] ?? 1))),
            'rate' => money($r['rate'] ?? 0),
        ];
    }
    return $out;
}

/** Other charges: [{label, amount}] such as transport, guide, safari jeep. */
function clean_extras($list): array
{
    $out = [];
    foreach (is_array($list) ? array_slice($list, 0, 20) : [] as $x) {
        if (!is_array($x) || str_clean($x['label'] ?? '', 160) === '') {
            continue;
        }
        $out[] = ['label' => str_clean($x['label'], 160), 'amount' => money($x['amount'] ?? 0)];
    }
    return $out;
}

function booking_total(array $rooms, array $extras): float
{
    $sum = 0.0;
    foreach ($rooms as $r) {
        $sum += $r['count'] * $r['nights'] * $r['rate'];
    }
    foreach ($extras as $x) {
        $sum += $x['amount'];
    }
    return round($sum, 2);
}

/** The agreement content the guest sees and signs (no internal notes, no signature). */
function booking_document(array $r): array
{
    return [
        'reference' => $r['reference'],
        'clientName' => $r['client_name'],
        'country' => $r['country'],
        'phone' => $r['phone'],
        'email' => $r['email'],
        'packageName' => $r['package_name'],
        'startDate' => $r['start_date'],
        'endDate' => $r['end_date'],
        'adults' => (int) $r['adults'],
        'children' => (int) $r['children'],
        'rooms' => json_decode((string) $r['rooms'], true) ?: [],
        'extras' => json_decode((string) $r['extras'], true) ?: [],
        'currency' => $r['currency'],
        'totalPrice' => (float) $r['total_price'],
        'advance' => (float) $r['advance'],
        'inclusions' => $r['inclusions'],
        'terms' => $r['terms'],
        'createdAt' => $r['created_at'],
    ];
}

function booking_hash(array $r): string
{
    return hash('sha256', json_encode(booking_document($r), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}

function booking_signed_part(array $r): ?array
{
    if ($r['status'] !== 'signed') {
        return null;
    }
    return [
        'signerName' => $r['signer_name'],
        'signature' => $r['signature'],
        'signedAt' => $r['signed_at'],
        'ip' => $r['signed_ip'],
        'documentHash' => $r['document_hash'],
    ];
}

function booking_to_api(array $r, bool $withSignature = true): array
{
    $signed = booking_signed_part($r);
    if ($signed && !$withSignature) {
        unset($signed['signature']);
    }
    return booking_document($r) + [
        'id' => (int) $r['id'],
        'token' => $r['token'],
        'status' => $r['status'],
        'notes' => $r['notes'],
        'unseen' => !(int) $r['admin_seen'],
        'signed' => $signed,
        'updatedAt' => $r['updated_at'],
    ];
}

function find_booking(int $id): array
{
    $stmt = db()->prepare('SELECT * FROM bookings WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) {
        fail('Booking not found.', 404);
    }
    return $row;
}

/** Validates the editable agreement fields from the admin form into DB columns. */
function booking_fields(array $in): array
{
    $name = str_clean($in['clientName'] ?? '', 160);
    $package = str_clean($in['packageName'] ?? '', 255);
    if ($name === '') {
        fail('Please enter the client’s name.', 422);
    }
    if ($package === '') {
        fail('Please choose or type the tour package.', 422);
    }
    $email = strtolower(str_clean($in['email'] ?? '', 190));
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        fail('That email address doesn’t look right.', 422);
    }
    $start = clean_date($in['startDate'] ?? null);
    $end = clean_date($in['endDate'] ?? null);
    if ($start && $end && $end < $start) {
        fail('The end date is before the start date.', 422);
    }
    $currency = strtoupper(str_clean($in['currency'] ?? 'USD', 3));
    if (!in_array($currency, BOOKING_CURRENCIES, true)) {
        $currency = 'USD';
    }
    $rooms = clean_rooms($in['rooms'] ?? []);
    $extras = clean_extras($in['extras'] ?? []);
    $total = booking_total($rooms, $extras);
    $advance = money($in['advance'] ?? 0);
    if ($advance > $total) {
        fail('The advance payment is more than the total price.', 422);
    }

    return [
        'client_name' => $name,
        'country' => str_clean($in['country'] ?? '', 80),
        'phone' => str_clean($in['phone'] ?? '', 40),
        'email' => $email,
        'package_name' => $package,
        'start_date' => $start,
        'end_date' => $end,
        'adults' => max(1, min(99, (int) ($in['adults'] ?? 1))),
        'children' => max(0, min(99, (int) ($in['children'] ?? 0))),
        'rooms' => json_encode($rooms, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        'extras' => json_encode($extras, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        'currency' => $currency,
        'total_price' => $total,
        'advance' => $advance,
        'inclusions' => str_clean($in['inclusions'] ?? '', 8000),
        'terms' => str_clean($in['terms'] ?? '', 20000),
        'notes' => str_clean($in['notes'] ?? '', 5000),
    ];
}

// ── Admin ────────────────────────────────────────────────────

function booking_list(): void
{
    require_admin();
    $where = [];
    $params = [];
    $status = $_GET['status'] ?? '';
    if (in_array($status, BOOKING_STATUSES, true)) {
        $where[] = 'status = ?';
        $params[] = $status;
    }
    $q = trim((string) ($_GET['q'] ?? ''));
    if ($q !== '') {
        $where[] = '(client_name LIKE ? OR reference LIKE ? OR package_name LIKE ? OR country LIKE ? OR phone LIKE ?)';
        array_push($params, ...array_fill(0, 5, "%$q%"));
    }
    $sql = 'SELECT * FROM bookings' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY created_at DESC, id DESC LIMIT 500';
    $stmt = db()->prepare($sql);
    $stmt->execute($params);

    $counts = array_fill_keys(BOOKING_STATUSES, 0);
    foreach (db()->query('SELECT status, COUNT(*) c FROM bookings GROUP BY status') as $r) {
        $counts[$r['status']] = (int) $r['c'];
    }
    $unseen = (int) db()->query("SELECT COUNT(*) FROM bookings WHERE status = 'signed' AND admin_seen = 0")->fetchColumn();
    json_out([
        'items' => array_map(fn ($r) => booking_to_api($r, false), $stmt->fetchAll()),
        'counts' => $counts,
        'unseenSigned' => $unseen,
    ]);
}

function booking_get(int $id): void
{
    require_admin();
    $row = find_booking($id);
    if (!(int) $row['admin_seen']) {
        db()->prepare('UPDATE bookings SET admin_seen = 1 WHERE id = ?')->execute([$id]);
        $row['admin_seen'] = 1;
    }
    json_out(['item' => booking_to_api($row)]);
}

function booking_create(): void
{
    require_admin();
    $row = booking_fields(body());
    $row['token'] = bin2hex(random_bytes(24));
    $row['status'] = 'sent';
    $cols = array_keys($row);
    db()->prepare('INSERT INTO bookings (`' . implode('`, `', $cols) . '`) VALUES (' . implode(', ', array_fill(0, count($cols), '?')) . ')')
        ->execute(array_values($row));
    $id = (int) db()->lastInsertId();
    db()->prepare('UPDATE bookings SET reference = ? WHERE id = ?')->execute([sprintf('SBT-%s-%04d', date('Y'), $id), $id]);
    json_out(['item' => booking_to_api(find_booking($id))], 201);
}

function booking_update(int $id): void
{
    require_admin();
    $row = find_booking($id);
    $in = body();

    // A signed agreement is a record: only its private notes and cancellation can change.
    if ($row['status'] === 'signed') {
        $sets = [];
        $params = [];
        if (array_key_exists('notes', $in)) {
            $sets[] = 'notes = ?';
            $params[] = str_clean($in['notes'], 5000);
        }
        if (($in['status'] ?? '') === 'cancelled') {
            $sets[] = "status = 'cancelled'";
        } elseif (count($in) > (array_key_exists('notes', $in) ? 1 : 0)) {
            fail('This agreement is already signed, so its details can’t be changed. Create a new booking instead.', 409);
        }
        if ($sets) {
            db()->prepare('UPDATE bookings SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute([...$params, $id]);
        }
        json_out(['item' => booking_to_api(find_booking($id))]);
    }

    // Quick status/notes change from the list (e.g. cancel, reopen).
    if (!isset($in['clientName'])) {
        $sets = [];
        $params = [];
        if (isset($in['status'])) {
            if (!in_array($in['status'], ['draft', 'sent', 'cancelled'], true)) {
                fail('Unknown status.', 422);
            }
            $sets[] = 'status = ?';
            $params[] = $in['status'];
        }
        if (array_key_exists('notes', $in)) {
            $sets[] = 'notes = ?';
            $params[] = str_clean($in['notes'], 5000);
        }
        if ($sets) {
            db()->prepare('UPDATE bookings SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute([...$params, $id]);
        }
        json_out(['item' => booking_to_api(find_booking($id))]);
    }

    $fields = booking_fields($in);
    if (isset($in['status']) && in_array($in['status'], ['draft', 'sent', 'cancelled'], true)) {
        $fields['status'] = $in['status'];
    }
    $sets = implode(', ', array_map(fn ($c) => "`$c` = ?", array_keys($fields)));
    db()->prepare("UPDATE bookings SET $sets WHERE id = ?")->execute([...array_values($fields), $id]);
    json_out(['item' => booking_to_api(find_booking($id))]);
}

function booking_delete(int $id): void
{
    require_admin();
    find_booking($id);
    db()->prepare('DELETE FROM bookings WHERE id = ?')->execute([$id]);
    json_out(['ok' => true]);
}

// ── Public (the guest's private link) ───────────────────────

function find_booking_by_token(string $token): array
{
    $stmt = db()->prepare('SELECT * FROM bookings WHERE token = ?');
    $stmt->execute([$token]);
    $row = $stmt->fetch();
    if (!$row || $row['status'] === 'draft') {
        fail('This agreement link is not valid. Please ask Sasoba Travels for a new link.', 404);
    }
    return $row;
}

function agreement_public_payload(array $row): array
{
    return [
        'agreement' => booking_document($row) + ['status' => $row['status'], 'signed' => booking_signed_part($row)],
        'company' => read_setting('contact') ?: new stdClass(),
    ];
}

function agreement_get(string $token): void
{
    rate_limit('agreement_view', 120, 60);
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex, nofollow');
    json_out(agreement_public_payload(find_booking_by_token($token)));
}

function agreement_sign(string $token): void
{
    rate_limit('agreement_sign', 20, 60);
    $row = find_booking_by_token($token);
    if ($row['status'] === 'signed') {
        fail('This agreement has already been signed.', 409);
    }
    if ($row['status'] === 'cancelled') {
        fail('This booking has been cancelled. Please contact Sasoba Travels.', 410);
    }

    $in = body();
    $name = str_clean($in['signerName'] ?? '', 160);
    if ($name === '') {
        fail('Please type your full name.', 422);
    }
    if (empty($in['agree'])) {
        fail('Please tick the box to accept the terms and conditions.', 422);
    }
    $sig = (string) ($in['signature'] ?? '');
    $prefix = 'data:image/png;base64,';
    if (strncmp($sig, $prefix, strlen($prefix)) !== 0 || strlen($sig) > SIGNATURE_MAX_BYTES) {
        fail('Please draw your signature in the box.', 422);
    }
    $png = base64_decode(substr($sig, strlen($prefix)), true);
    if ($png === false || strncmp($png, "\x89PNG\r\n\x1a\n", 8) !== 0) {
        fail('Please draw your signature in the box.', 422);
    }

    // Only the first signature counts, even if two arrive at once.
    $stmt = db()->prepare(
        "UPDATE bookings SET status = 'signed', signer_name = ?, signature = ?, signed_at = NOW(), signed_ip = ?, signed_user_agent = ?,
         document_hash = ?, admin_seen = 0 WHERE id = ? AND status = 'sent'"
    );
    $stmt->execute([$name, $sig, client_ip(), str_clean($_SERVER['HTTP_USER_AGENT'] ?? '', 255), booking_hash($row), $row['id']]);
    if ($stmt->rowCount() === 0) {
        fail('This agreement has already been signed.', 409);
    }
    json_out(agreement_public_payload(find_booking((int) $row['id'])));
}
