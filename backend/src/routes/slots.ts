import { Router } from 'express';
import type { RowDataPacket } from 'mysql2';
import { pool } from '../db.js';
import { HttpError } from '../errors.js';
import { isIsoDate } from '../validation.js';

export const slotsRouter = Router();

/**
 * GET /slots[?date=AAAA-MM-JJ]
 * Créneaux à venir, triés chronologiquement, avec leur disponibilité.
 */
slotsRouter.get('/', async (req, res) => {
  const { date } = req.query;
  const params: string[] = [];
  let dateFilter = '';

  if (date !== undefined) {
    if (typeof date !== 'string' || !isIsoDate(date)) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Le paramètre "date" doit être au format AAAA-MM-JJ.', {
        date: 'Format attendu : AAAA-MM-JJ (ex. 2026-12-18).',
      });
    }
    // Filtre par plage plutôt que DATE(starts_at) = ? pour garder l'index.
    dateFilter = 'AND s.starts_at >= ? AND s.starts_at < ? + INTERVAL 1 DAY';
    params.push(date, date);
  }

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT s.id,
            DATE_FORMAT(s.starts_at, '%Y-%m-%d') AS date,
            DATE_FORMAT(s.starts_at, '%H:%i')    AS time,
            s.duration_minutes                   AS durationMinutes,
            b.id IS NULL                         AS available
       FROM slots s
       LEFT JOIN bookings b ON b.slot_id = s.id
      WHERE s.starts_at > NOW() ${dateFilter}
      ORDER BY s.starts_at`,
    params,
  );

  res.json({ data: rows.map((r) => ({ ...r, available: Boolean(r.available) })) });
});
