import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, api, type Booking, type Slot } from './api';
import { BookingForm } from './components/BookingForm';
import { DayPicker } from './components/DayPicker';
import { IconAlert, IconCheck, IconRefresh } from './components/Icons';
import { MyBookings } from './components/MyBookings';
import { SlotGrid } from './components/SlotGrid';
import { groupByDate, longDate } from './format';

const EMAIL_KEY = 'salon.email';
const readEmail = () => {
  try { return localStorage.getItem(EMAIL_KEY) ?? ''; } catch { return ''; }
};
const saveEmail = (email: string) => {
  try { localStorage.setItem(EMAIL_KEY, email); } catch { /* stockage indisponible : sans conséquence */ }
};

export default function App() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const [email, setEmail] = useState(readEmail);
  const [bookingsRefresh, setBookingsRefresh] = useState(0);

  // Les créneaux déjà affichés restent visibles pendant un rafraîchissement.
  const loadSlots = useCallback(async () => {
    try {
      setSlots(await api.getSlots());
      setStatus('ready');
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Impossible de charger les créneaux.');
      setStatus('error');
    }
  }, []);

  // oxlint-disable-next-line react/set-state-in-effect -- chargement réseau au montage
  useEffect(() => { loadSlots(); }, [loadSlots]);

  const days = useMemo(() => groupByDate(slots), [slots]);
  const firstOpenDay = useMemo(() => slots.find((s) => s.available)?.date ?? slots[0]?.date ?? null, [slots]);
  const activeDate = selectedDate && days.has(selectedDate) ? selectedDate : firstOpenDay;
  const daySlots = activeDate ? days.get(activeDate) ?? [] : [];
  const selectedSlot = slots.find((s) => s.id === selectedSlotId && s.available) ?? null;

  function handleBooked(booking: Booking) {
    setConfirmed(booking);
    setSelectedSlotId(null);
    setNotice('');
    setEmail(booking.email);
    saveEmail(booking.email);
    setBookingsRefresh((n) => n + 1);
    loadSlots();
  }

  function handleSlotTaken(message: string) {
    setNotice(message);
    setSelectedSlotId(null);
    loadSlots();
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    saveEmail(value);
  }

  return (
    <>
      <a className="skip-link" href="#reserver">Aller à la réservation</a>
      <header className="header">
        <div className="container header__inner">
          <a className="brand" href="#" aria-label="Atelier Nala, accueil">
            <span className="brand__mark" aria-hidden="true">N</span>
            <span>Atelier Nala</span>
          </a>
          <nav aria-label="Navigation principale">
            <a href="#reserver">Réserver</a>
            <a href="#mes-reservations">Mes réservations</a>
          </nav>
        </div>
      </header>

      <main className="container">
        <div className="hero">
          <p className="eyebrow">Coiffure & soins · Abidjan</p>
          <h1>Réservez votre moment</h1>
          <p className="hero__lead">Choisissez un jour puis un horaire. Confirmation immédiate, sans création de compte.</p>
        </div>

        <section id="reserver" className="layout" aria-labelledby="slots-title">
          <div className="card">
            <div className="card__head">
              <h2 id="slots-title" className="card__title">Créneaux disponibles</h2>
              <button className="btn btn--ghost" type="button" onClick={loadSlots} aria-label="Actualiser les créneaux">
                <IconRefresh /> <span className="hide-sm">Actualiser</span>
              </button>
            </div>

            <div aria-live="polite">
              {notice && <p className="alert alert--warning"><IconAlert /> {notice}</p>}
            </div>

            {status === 'loading' && (
              <div className="skeleton" aria-busy="true" aria-label="Chargement des créneaux">
                {Array.from({ length: 8 }, (_, i) => <span key={i} />)}
              </div>
            )}

            {status === 'error' && (
              <div className="empty" role="alert">
                <p>{loadError}</p>
                <button className="btn btn--secondary" type="button" onClick={() => { setStatus('loading'); loadSlots(); }}>Réessayer</button>
              </div>
            )}

            {status === 'ready' && slots.length === 0 && (
              <div className="empty"><p>Aucun créneau n'est ouvert pour le moment. Revenez bientôt.</p></div>
            )}

            {status === 'ready' && slots.length > 0 && (
              <>
                <DayPicker days={days} selected={activeDate} onSelect={(d) => { setSelectedDate(d); setSelectedSlotId(null); }} />
                {activeDate && <p className="day-heading">{longDate(activeDate)}</p>}
                <SlotGrid slots={daySlots} selectedId={selectedSlotId} onSelect={(s) => { setSelectedSlotId(s.id); setConfirmed(null); setNotice(''); }} />
              </>
            )}
          </div>

          <aside className="sidebar">
            {confirmed ? (
              <div className="card confirmation" role="status">
                <span className="confirmation__icon"><IconCheck /></span>
                <h2 className="card__title">Réservation confirmée</h2>
                <p>
                  À bientôt, <strong>{confirmed.name}</strong> ! Rendez-vous le{' '}
                  <strong>{longDate(confirmed.slot.date).toLowerCase()}</strong> à <strong>{confirmed.slot.time}</strong>.
                </p>
                <p className="muted">Réservation n°{confirmed.id} · {confirmed.email}</p>
                <button className="btn btn--secondary" type="button" onClick={() => setConfirmed(null)}>
                  Réserver un autre créneau
                </button>
              </div>
            ) : (
              <BookingForm
                key={email}
                slot={selectedSlot}
                defaultEmail={email}
                onBooked={handleBooked}
                onSlotTaken={handleSlotTaken}
              />
            )}
          </aside>
        </section>

        <MyBookings key={email} email={email} refreshKey={bookingsRefresh} onEmailChange={handleEmailChange} />
      </main>

      <footer className="footer">
        <div className="container">Atelier Nala · Lun–Sam, 9 h – 18 h</div>
      </footer>
    </>
  );
}
