import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, api, type Booking } from '../api';
import { longDate } from '../format';
import { IconAlert } from './Icons';

type Props = { email: string; refreshKey: number; onEmailChange: (email: string) => void };

export function MyBookings({ email, refreshKey, onEmailChange }: Props) {
  const [input, setInput] = useState(email);
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (value: string) => {
    setLoading(true);
    setError('');
    try {
      setBookings(await api.getBookings(value));
    } catch (err) {
      setBookings(null);
      setError(err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Recharge après une nouvelle réservation (le parent remonte ce composant si l'e-mail change).
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- chargement réseau
    if (email) load(email);
  }, [email, refreshKey, load]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const value = input.trim();
    if (value === email) load(value);
    else onEmailChange(value);
  }

  return (
    <section id="mes-reservations" className="section" aria-labelledby="my-title">
      <h2 id="my-title" className="section__title">Mes réservations</h2>
      <form className="lookup" onSubmit={handleSubmit} noValidate>
        <label htmlFor="lookup-email" className="sr-only">Adresse e-mail utilisée lors de la réservation</label>
        <input
          id="lookup-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Votre adresse e-mail"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="btn btn--secondary" type="submit" disabled={loading || !input.trim()}>
          {loading ? 'Recherche…' : 'Voir'}
        </button>
      </form>

      <div aria-live="polite">
        {error && <p className="alert alert--error"><IconAlert /> {error}</p>}
        {bookings && bookings.length === 0 && <p className="muted">Aucune réservation pour cette adresse.</p>}
        {bookings && bookings.length > 0 && (
          <ul className="booking-list">
            {bookings.map((b) => (
              <li key={b.id} className="booking-item">
                <div>
                  <p className="booking-item__date">{longDate(b.slot.date)}</p>
                  <p className="muted">{b.slot.time} · {b.slot.durationMinutes} min · au nom de {b.name}</p>
                </div>
                <span className={b.upcoming ? 'badge badge--upcoming' : 'badge'}>{b.upcoming ? 'À venir' : 'Passée'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
