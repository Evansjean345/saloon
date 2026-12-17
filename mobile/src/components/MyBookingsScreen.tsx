import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api, errorMessage, type Booking } from '../api';
import { longDate } from '../format';
import { colors, shared } from '../theme';
import { Alert } from './Alert';

type Props = { email: string; refreshKey: number; onEmailChange: (email: string) => void };

export function MyBookingsScreen({ email, refreshKey, onEmailChange }: Props) {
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
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (email) load(email);
  }, [email, refreshKey, load]);

  function search() {
    const value = input.trim();
    if (value === email) load(value);
    else onEmailChange(value);
  }

  return (
    <FlatList
      data={bookings ?? []}
      keyExtractor={(b) => String(b.id)}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={shared.label} nativeID="lookup-label">E-mail utilisé lors de la réservation</Text>
          <View style={styles.lookup}>
            <TextInput
              style={[shared.input, styles.lookupInput]}
              value={input}
              onChangeText={setInput}
              placeholder="vous@exemple.com"
              placeholderTextColor={colors.disabledText}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              returnKeyType="search"
              onSubmitEditing={search}
              accessibilityLabelledBy="lookup-label"
              accessibilityLabel="E-mail utilisé lors de la réservation"
            />
            <Pressable
              style={({ pressed }) => [shared.btnSecondary, (!input.trim() || loading) && shared.disabled, pressed && shared.pressed]}
              onPress={search}
              disabled={!input.trim() || loading}
              accessibilityRole="button"
            >
              {loading ? <ActivityIndicator color={colors.ink} /> : <Text style={shared.btnSecondaryText}>Voir</Text>}
            </Pressable>
          </View>
          {error !== '' && <Alert message={error} />}
          {bookings?.length === 0 && <Text style={shared.muted}>Aucune réservation pour cette adresse.</Text>}
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.item} accessible accessibilityLabel={`${longDate(item.slot.date)} à ${item.slot.time}, ${item.upcoming ? 'à venir' : 'passée'}`}>
          <View style={styles.itemBody}>
            <Text style={styles.itemDate}>{longDate(item.slot.date)}</Text>
            <Text style={shared.muted}>{item.slot.time} · {item.slot.durationMinutes} min · {item.name}</Text>
          </View>
          <Text style={[styles.badge, item.upcoming && styles.badgeUpcoming]}>{item.upcoming ? 'À venir' : 'Passée'}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingTop: 8, gap: 8, maxWidth: 700, width: '100%', alignSelf: 'center' },
  header: { gap: 12, marginBottom: 4 },
  lookup: { flexDirection: 'row', gap: 8 },
  lookupInput: { flex: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  itemBody: { flex: 1, gap: 2 },
  itemDate: { fontSize: 15, fontWeight: '700', color: colors.ink },
  badge: { fontSize: 12, fontWeight: '700', color: colors.muted, backgroundColor: colors.neutralSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  badgeUpcoming: { color: colors.success, backgroundColor: colors.successSoft },
});
