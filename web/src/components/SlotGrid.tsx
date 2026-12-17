import type { Slot } from '../api';

type Props = {
  slots: Slot[];
  selectedId: number | null;
  onSelect: (slot: Slot) => void;
};

export function SlotGrid({ slots, selectedId, onSelect }: Props) {
  const periods = [
    { label: 'Matin', items: slots.filter((s) => s.time < '12:00') },
    { label: 'Après-midi', items: slots.filter((s) => s.time >= '12:00') },
  ].filter((p) => p.items.length > 0);

  return (
    <div className="periods">
      {periods.map((period) => (
        <section key={period.label} aria-label={period.label}>
          <h3 className="period__title">{period.label}</h3>
          <div className="slot-grid">
            {period.items.map((slot) => (
              <button
                key={slot.id}
                type="button"
                className="slot"
                disabled={!slot.available}
                aria-pressed={slot.id === selectedId}
                aria-label={slot.available ? `${slot.time}, disponible` : `${slot.time}, déjà réservé`}
                onClick={() => onSelect(slot)}
              >
                <span className="slot__time">{slot.time}</span>
                {!slot.available && <span className="slot__tag">Pris</span>}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
