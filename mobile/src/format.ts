// "2026-12-18" est lu comme une date locale (et non UTC) pour éviter un décalage d'un jour.
const toDate = (date: string) => new Date(`${date}T00:00:00`);
const fmt = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', options);

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const weekdayShort = (date: string) => capitalize(fmt({ weekday: 'short' }).format(toDate(date)).replace('.', ''));
export const dayOfMonth = (date: string) => fmt({ day: 'numeric' }).format(toDate(date));
export const monthShort = (date: string) => fmt({ month: 'short' }).format(toDate(date)).replace('.', '');
export const longDate = (date: string) => capitalize(fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(toDate(date)));

/** Regroupe les créneaux par jour, dans l'ordre reçu (déjà trié par l'API). */
export function groupByDate<T extends { date: string }>(items: T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(item.date, [...(groups.get(item.date) ?? []), item]);
  return groups;
}
