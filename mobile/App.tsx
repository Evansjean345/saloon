import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Booking } from './src/api';
import { MyBookingsScreen } from './src/components/MyBookingsScreen';
import { SlotsScreen } from './src/components/SlotsScreen';
import { colors } from './src/theme';

type Tab = 'slots' | 'bookings';

export default function App() {
  const [tab, setTab] = useState<Tab>('slots');
  // L'e-mail saisi lors d'une réservation pré-remplit "Mes réservations".
  const [email, setEmail] = useState('');
  const [bookingsRefresh, setBookingsRefresh] = useState(0);

  function handleBooked(booking: Booking) {
    setEmail(booking.email);
    setBookingsRefresh((n) => n + 1);
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.mark}><Text style={styles.markText}>N</Text></View>
            <View>
              <Text style={styles.brandName} accessibilityRole="header">Atelier Nala</Text>
              <Text style={styles.brandSub}>Coiffure & soins · Abidjan</Text>
            </View>
          </View>

          <View style={styles.tabs} accessibilityRole="tablist">
            {([['slots', 'Réserver'], ['bookings', 'Mes réservations']] as const).map(([key, label]) => (
              <Pressable
                key={key}
                onPress={() => setTab(key)}
                style={[styles.tab, tab === key && styles.tabActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === key }}
              >
                <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {tab === 'slots' ? (
          <SlotsScreen email={email} onBooked={handleBooked} />
        ) : (
          <MyBookingsScreen key={email} email={email} refreshKey={bookingsRefresh} onEmailChange={setEmail} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 16 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  markText: { color: colors.bg, fontSize: 18, fontWeight: '700' },
  brandName: { fontSize: 20, fontWeight: '700', color: colors.ink },
  brandSub: { fontSize: 13, color: colors.muted },
  tabs: { flexDirection: 'row', backgroundColor: colors.neutralSoft, borderRadius: 12, padding: 4 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  tabActive: { backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  tabText: { fontSize: 15, fontWeight: '600', color: colors.muted },
  tabTextActive: { color: colors.ink },
});
