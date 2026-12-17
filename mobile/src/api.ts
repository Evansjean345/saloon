import Constants from 'expo-constants';
import { Platform } from 'react-native';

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

/**
 * Sur un vrai téléphone, "localhost" désigne le téléphone lui-même.
 * 1. EXPO_PUBLIC_API_URL (fichier .env) si défini ;
 * 2. sinon l'IP de l'ordinateur qui fait tourner Expo (hostUri = "192.168.x.x:8081") ;
 * 3. sinon les adresses par défaut des émulateurs.
 */
function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:3000`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
}

export const BASE_URL = resolveBaseUrl();

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Sans délai max, une mauvaise IP laisse l'écran en chargement de longues secondes.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...init, signal: controller.signal });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', `Impossible de joindre l'API (${BASE_URL}). Vérifiez qu'elle tourne et que le téléphone est sur le même Wi-Fi.`);
  } finally {
    clearTimeout(timer);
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

export const errorMessage = (err: unknown) => (err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.');
