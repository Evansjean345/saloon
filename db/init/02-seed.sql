-- Jeu de données : créneaux de 30 min sur les 14 prochains jours,
-- du lundi au samedi, de 09:00 à 17:30 (dernier créneau), dimanche fermé.
-- Idempotent : INSERT IGNORE + clé unique sur starts_at, on peut le rejouer
-- sans dupliquer (c'est ce que fait `npm run db:seed`).

INSERT IGNORE INTO slots (starts_at, duration_minutes)
WITH RECURSIVE
  days AS (
    SELECT CURDATE() + INTERVAL 1 DAY AS d
    UNION ALL
    SELECT d + INTERVAL 1 DAY FROM days WHERE d < CURDATE() + INTERVAL 14 DAY
  ),
  times AS (
    SELECT TIME('09:00:00') AS t
    UNION ALL
    SELECT ADDTIME(t, '00:30:00') FROM times WHERE t < TIME('17:30:00')
  )
SELECT TIMESTAMP(days.d, times.t), 30
FROM days CROSS JOIN times
WHERE DAYOFWEEK(days.d) <> 1 -- 1 = dimanche
ORDER BY days.d, times.t;       -- ids dans l'ordre chronologique

-- Quelques réservations de démonstration pour voir des créneaux "pris".
INSERT IGNORE INTO bookings (slot_id, customer_name, customer_email)
SELECT id, 'Awa Koné', 'awa.kone@example.com'
FROM slots
WHERE starts_at = (SELECT MIN(starts_at) FROM slots WHERE starts_at > NOW() AND TIME(starts_at) = '10:00:00');

INSERT IGNORE INTO bookings (slot_id, customer_name, customer_email)
SELECT id, 'Yao Kouassi', 'yao.kouassi@example.com'
FROM slots
WHERE starts_at = (SELECT MIN(starts_at) FROM slots WHERE starts_at > NOW() AND TIME(starts_at) = '14:30:00');
