import type { Slot } from '../api';
import { dayOfMonth, longDate, monthShort, weekdayShort } from '../format';

type Props = {
  days: Map<string, Slot[]>;
  selected: string | null;
  onSelect: (date: string) => void;
};

export function DayPicker({ days, selected, onSelect }: Props) {
  return (
    <div className="day-picker" role="group" aria-label="Choisir un jour">
      {[...days].map(([date, slots]) => {
        const free = slots.filter((s) => s.available).length;
        return (
          <button
            key={date}
            type="button"
            className="day"
            aria-pressed={date === selected}
            aria-label={`${longDate(date)}, ${free ? `${free} créneau${free > 1 ? 'x' : ''} libre${free > 1 ? 's' : ''}` : 'complet'}`}
            onClick={() => onSelect(date)}
          >
            <span className="day__weekday">{weekdayShort(date)}</span>
            <span className="day__number">{dayOfMonth(date)}</span>
            <span className="day__month">{monthShort(date)}</span>
            <span className={free ? 'day__count' : 'day__count day__count--full'}>{free ? `${free} libres` : 'Complet'}</span>
          </button>
        );
      })}
    </div>
  );
}
