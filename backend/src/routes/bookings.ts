import { Router } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db.js';
import { HttpError } from '../errors.js';
import { normalizeEmail, parseBookingInput } from '../validation.js';

export const bookingsRouter = Router();

const BOOKING_SELECT = `
  SELECT b.id, b.customer_name AS name, b.customer_email AS email,
         DATE_FORMAT(b.created_at, '%Y-%m-%dT%H:%i:%sZ') AS createdAt,
         s.id AS slotId,
         DATE_FORMAT(s.starts_at, '%Y-%m-%d') AS date,
         DATE_FORMAT(s.starts_at, '%H:%i')    AS time,
         s.duration_minutes AS durationMinutes,
         s.starts_at > NOW() AS upcoming
    FROM bookings b
    JOIN slots s ON s.id = b.slot_id`;

const toBooking = (r: RowDataPacket) => ({
  id: r.id,
  name: r.name,
  email: r.email,
  createdAt: r.createdAt,
  slot: { id: r.slotId, date: r.date, time: r.time, durationMinutes: r.durationMinutes },
  upcoming: Boolean(r.upcoming),
});

/**
 * POST /bookings  { name, email, slotId }
 * 201 créée · 400 champs invalides · 404 créneau inconnu · 409 déjà pris · 422 créneau passé
 */
bookingsRouter.post('/', async (req, res) => {
  const { name, email, slotId } = parseBookingInput(req.body);

  const [slots] = await pool.query<RowDataPacket[]>(
    'SELECT id, starts_at > NOW() AS upcoming FROM slots WHERE id = ?',
    [slotId],
  );
  if (slots.length === 0) {
    throw new HttpError(404, 'SLOT_NOT_FOUND', `Le créneau n°${slotId} n'existe pas.`);
  }
  if (!slots[0].upcoming) {
    throw new HttpError(422, 'SLOT_IN_PAST', 'Ce créneau est déjà passé. Merci de choisir un créneau à venir.');
  }

  let bookingId: number;
  try {
    // Pas de "SELECT puis INSERT" pour vérifier la disponibilité : la contrainte
    // UNIQUE(slot_id) tranche de façon atomique, même sous accès concurrents.
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO bookings (slot_id, customer_name, customer_email) VALUES (?, ?, ?)',
      [slotId, name, email],
    );
    bookingId = result.insertId;
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'ER_DUP_ENTRY') {
      throw new HttpError(409, 'SLOT_ALREADY_BOOKED', "Ce créneau est déjà réservé. Merci d'en choisir un autre.");
    }
    if (code === 'ER_NO_REFERENCED_ROW_2') {
      throw new HttpError(404, 'SLOT_NOT_FOUND', `Le créneau n°${slotId} n'existe pas.`);
    }
    throw err;
  }

  const [rows] = await pool.query<RowDataPacket[]>(`${BOOKING_SELECT} WHERE b.id = ?`, [bookingId]);
  res.status(201).json({ data: toBooking(rows[0]) });
});

/** GET /bookings?email=…  Réservations d'un client (insensible à la casse). */
bookingsRouter.get('/', async (req, res) => {
  const email = normalizeEmail(req.query.email);
  if (!email) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Le paramètre "email" est obligatoire et doit être une adresse valide.', {
      email: "L'adresse e-mail est invalide.",
    });
  }

  const [rows] = await pool.query<RowDataPacket[]>(
    `${BOOKING_SELECT} WHERE b.customer_email = ? ORDER BY s.starts_at`,
    [email],
  );
  res.json({ data: rows.map(toBooking) });
});
