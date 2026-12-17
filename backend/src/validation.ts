import { HttpError } from './errors.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length <= 255 && EMAIL_RE.test(email) ? email : null;
}

/** "2026-02-30" est refusé : on vérifie que la date existe vraiment. */
export function isIsoDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

export type BookingInput = { name: string; email: string; slotId: number };

/** Valide le corps de POST /bookings et renvoie toutes les erreurs d'un coup. */
export function parseBookingInput(body: unknown): BookingInput {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const fields: Record<string, string> = {};

  const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2 || name.length > 100) fields.name = 'Le nom doit contenir entre 2 et 100 caractères.';

  const email = normalizeEmail(b.email);
  if (!email) fields.email = "L'adresse e-mail est invalide.";

  const slotId = typeof b.slotId === 'string' && /^\d+$/.test(b.slotId) ? Number(b.slotId) : b.slotId;
  if (typeof slotId !== 'number' || !Number.isSafeInteger(slotId) || slotId <= 0) {
    fields.slotId = "L'identifiant du créneau (slotId) doit être un entier positif.";
  }

  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Certains champs sont invalides.', fields);
  }
  return { name, email: email!, slotId: slotId as number };
}
