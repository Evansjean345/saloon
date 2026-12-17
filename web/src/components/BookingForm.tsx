import { useState, type FormEvent } from 'react';
import { ApiError, api, type Booking, type Slot } from '../api';
import { longDate } from '../format';
import { IconAlert, IconCalendar, IconClock } from './Icons';

type Props = {
  slot: Slot | null;
  defaultEmail: string;
  onBooked: (booking: Booking) => void;
  onSlotTaken: (message: string) => void;
};

export function BookingForm({ slot, defaultEmail, onBooked, onSlotTaken }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState(defaultEmail);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!slot || submitting) return;
    setSubmitting(true);
    setFieldErrors({});
    setFormError('');
    try {
      onBooked(await api.createBooking({ name, email, slotId: slot.id }));
    } catch (err) {
      const apiError = err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Une erreur inattendue est survenue.');
      // Créneau pris entre-temps (409) ou passé (422) : on rafraîchit la grille.
      if (apiError.status === 409 || apiError.status === 422) onSlotTaken(apiError.message);
      else {
        setFieldErrors(apiError.fields ?? {});
        setFormError(apiError.fields ? '' : apiError.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card booking-form" onSubmit={handleSubmit} noValidate aria-labelledby="form-title">
      <h2 id="form-title" className="card__title">Vos informations</h2>

      {slot ? (
        <div className="summary">
          <p><IconCalendar /> {longDate(slot.date)}</p>
          <p><IconClock /> {slot.time} · {slot.durationMinutes} min</p>
        </div>
      ) : (
        <p className="summary summary--empty">Sélectionnez un horaire pour continuer.</p>
      )}

      <div className="field">
        <label htmlFor="name">Nom complet</label>
        <input
          id="name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!fieldErrors.name}
          aria-describedby={fieldErrors.name ? 'name-error' : undefined}
          placeholder="Ex. Awa Koné"
        />
        {fieldErrors.name && <p id="name-error" className="field__error">{fieldErrors.name}</p>}
      </div>

      <div className="field">
        <label htmlFor="email">Adresse e-mail</label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!fieldErrors.email}
          aria-describedby={fieldErrors.email ? 'email-error' : 'email-hint'}
          placeholder="vous@exemple.com"
        />
        {fieldErrors.email ? (
          <p id="email-error" className="field__error">{fieldErrors.email}</p>
        ) : (
          <p id="email-hint" className="field__hint">Elle vous permet de retrouver vos réservations.</p>
        )}
      </div>

      {formError && (
        <p className="alert alert--error" role="alert"><IconAlert /> {formError}</p>
      )}

      <button className="btn btn--primary" type="submit" disabled={!slot || submitting}>
        {submitting ? 'Réservation en cours…' : slot ? `Réserver ${slot.time}` : 'Réserver'}
      </button>
    </form>
  );
}
