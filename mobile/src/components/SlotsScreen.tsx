import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { api, errorMessage, type Booking, type Slot } from '../api';
import { dayOfMonth, groupByDate, longDate, monthShort, weekdayShort } from '../format';
import { colors, shared } from '../theme';
import { Alert } from './Alert';
import { BookingSheet } from './BookingSheet';

const PADDING = 20;
const GAP = 8;

type Props = { email: string; onBooked: (booking: Booking) => void };

export function SlotsScreen({ email, onBooked }: Props) {
  const { width } = useWindowDimensions();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);

  const load = useCallback(async () => {
    try {
      setSlots(await api.getSlots());
      setStatus('ready');
    } catch (err) {
      setError(errorMessage(err));
      setStatus('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const days = useMemo(() => groupByDate(slots), [slots]);
  const firstOpenDay = slots.find((s) => s.available)?.date ?? slots[0]?.date ?? null;
  const activeDate = selectedDate && days.has(selectedDate) ? selectedDate : firstOpenDay;
  const daySlots = activeDate ? days.get(activeDate) ?? [] : [];
  const columns = width > 500 ? 4 : 3;
  const slotWidth = (Math.min(width, 700) - PADDING * 2 - GAP * (columns - 1)) / columns;

  const periods = [
    { label: 'Matin', items: daySlots.filter((s) => s.time < '12:00') },
    { label: 'Après-midi', items: daySlots.filter((s) => s.time >= '12:00') },
  ].filter((p) => p.items.length > 0);

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} />}
      >
        {status === 'loading' && <ActivityIndicator style={styles.loader} color={colors.accent} accessibilityLabel="Chargement des créneaux" />}

        {status === 'error' && (
          <View style={styles.gap}>
            <Alert message={error} />
            <Pressable style={({ pressed }) => [shared.btnSecondary, pressed && shared.pressed]} onPress={() => { setStatus('loading'); load(); }} accessibilityRole="button">
              <Text style={shared.btnSecondaryText}>Réessayer</Text>
            </Pressable>
          </View>
        )}

        {status === 'ready' && slots.length === 0 && (
          <Text style={shared.muted}>Aucun créneau n'est ouvert pour le moment. Revenez bientôt.</Text>
        )}

        {status === 'ready' && slots.length > 0 && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days} style={styles.daysScroller}>
              {[...days].map(([date, items]) => {
                const free = items.filter((s) => s.available).length;
                const active = date === activeDate;
                return (
                  <Pressable
                    key={date}
                    onPress={() => setSelectedDate(date)}
                    style={[styles.day, active && styles.dayActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${longDate(date)}, ${free ? `${free} créneaux libres` : 'complet'}`}
                  >
                    <Text style={[styles.dayText, active && styles.dayTextActive]}>{weekdayShort(date)}</Text>
                    <Text style={[styles.dayNumber, active && styles.dayTextActive]}>{dayOfMonth(date)}</Text>
                    <Text style={[styles.dayText, active && styles.dayTextActive]}>{monthShort(date)}</Text>
                    <Text style={[styles.dayCount, !free && styles.dayCountFull, active && styles.dayCountActive]}>{free ? `${free} libres` : 'Complet'}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {activeDate && <Text style={styles.dayHeading} accessibilityRole="header">{longDate(activeDate)}</Text>}

            {periods.map((period) => (
              <View key={period.label} style={styles.period}>
                <Text style={styles.periodTitle}>{period.label.toUpperCase()}</Text>
                <View style={styles.grid}>
                  {period.items.map((slot) => (
                    <Pressable
                      key={slot.id}
                      disabled={!slot.available}
                      onPress={() => setSelectedSlot(slot)}
                      style={({ pressed }) => [styles.slot, { width: slotWidth }, !slot.available && styles.slotTaken, pressed && styles.slotPressed]}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: !slot.available }}
                      accessibilityLabel={slot.available ? `${slot.time}, disponible` : `${slot.time}, déjà réservé`}
                    >
                      <Text style={[styles.slotTime, !slot.available && styles.slotTimeTaken]}>{slot.time}</Text>
                      {!slot.available && <Text style={styles.slotTag}>Pris</Text>}
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <BookingSheet
        key={selectedSlot?.id ?? 'none'}
        slot={selectedSlot}
        defaultEmail={email}
        onClose={() => setSelectedSlot(null)}
        onBooked={(booking) => { onBooked(booking); load(); }}
        onSlotTaken={load}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: PADDING, paddingTop: 8, maxWidth: 700, width: '100%', alignSelf: 'center' },
  loader: { marginTop: 40 },
  gap: { gap: 12 },
  daysScroller: { marginHorizontal: -PADDING },
  days: { paddingHorizontal: PADDING, gap: 8, paddingVertical: 4 },
  day: { minWidth: 72, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center', gap: 2, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  dayActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  dayText: { fontSize: 13, color: colors.ink },
  dayNumber: { fontSize: 22, fontWeight: '700', color: colors.ink },
  dayTextActive: { color: '#FFFFFF' },
  dayCount: { fontSize: 11, fontWeight: '700', color: colors.success, marginTop: 2 },
  dayCountFull: { color: colors.muted },
  dayCountActive: { color: '#F2E7DD' },
  dayHeading: { fontSize: 16, fontWeight: '700', color: colors.ink, marginTop: 16 },
  period: { marginTop: 14 },
  periodTitle: { fontSize: 12, fontWeight: '700', color: colors.muted, letterSpacing: 0.6, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  slot: { minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  slotPressed: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  slotTaken: { backgroundColor: colors.neutralSoft, borderStyle: 'dashed' },
  slotTime: { fontSize: 16, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  slotTimeTaken: { color: colors.disabledText, textDecorationLine: 'line-through' },
  slotTag: { fontSize: 11, color: colors.disabledText },
});
