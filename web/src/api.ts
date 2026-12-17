export type Slot = {
  id: number;
  date: string; // AAAA-MM-JJ
  time: string; // HH:mm
  durationMinutes: number;
  available: boolean;
};

export type Booking = {
  id: number;
  name: string;
  email: string;
  createdAt: string;
  upcoming: boolean;
  slot: Omit<Slot, 'available'>;
};

export type BookingInput = { name: string; email: string; slotId: number };

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, init);
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', "Impossible de joindre le serveur. Vérifiez que l'API est démarrée.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const e = body?.error;
    throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? `Erreur inattendue (${res.status}).`, e?.fields);
  }
  return body.data as T;
}

export const api = {
  getSlots: () => request<Slot[]>('/slots'),
  createBooking: (input: BookingInput) =>
    request<Booking>('/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  getBookings: (email: string) => request<Booking[]>(`/bookings?email=${encodeURIComponent(email)}`),
};
