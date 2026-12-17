import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError, api, type Booking, type Slot } from '../api';
import { longDate } from '../format';
import { colors, shared } from '../theme';
import { Alert } from './Alert';

type Props = {
  slot: Slot | null;
  defaultEmail: string;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
  onSlotTaken: () => void;
};

export function BookingSheet({ slot, defaultEmail, onClose, onBooked, onSlotTaken }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(defaultEmail);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [slotTaken, setSlotTaken] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  async function submit() {
    if (!slot || submitting) return;
    setSubmitting(true);
    setFieldErrors({});
    setError('');
    try {
      const booking = await api.createBooking({ name, email, slotId: slot.id });
      setConfirmed(booking);
      onBooked(booking);
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError(0, 'UNKNOWN', 'Une erreur inattendue est survenue.');
      // 409 (déjà pris) / 422 (passé) : la grille derrière est rafraîchie.
      if (e.status === 409 || e.status === 422) {
        setSlotTaken(true);
        onSlotTaken();
      }
      setFieldErrors(e.fields ?? {});
      setError(e.fields ? '' : e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal visible={slot !== null} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fermer" accessibilityRole="button" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={shared.title} accessibilityRole="header">{confirmed ? 'Réservation confirmée' : 'Réserver ce créneau'}</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Fermer">
              <Ionicons name="close" size={24} color={colors.muted} />
            </Pressable>
          </View>

          {slot && (
            <View style={styles.summary}>
              <View style={styles.summaryRow}>
                <Ionicons name="calendar-outline" size={18} color={colors.accent} />
                <Text style={styles.summaryText}>{longDate(slot.date)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Ionicons name="time-outline" size={18} color={colors.accent} />
                <Text style={styles.summaryText}>{slot.time} · {slot.durationMinutes} min</Text>
              </View>
            </View>
          )}

          {confirmed ? (
            <View style={styles.gap}>
              <View style={styles.success}>
                <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                <Text style={styles.successText}>
                  À bientôt, {confirmed.name} ! Réservation n°{confirmed.id} enregistrée pour {confirmed.email}.
                </Text>
              </View>
              <Pressable style={({ pressed }) => [shared.btnPrimary, pressed && shared.pressed]} onPress={onClose} accessibilityRole="button">
                <Text style={shared.btnPrimaryText}>Terminé</Text>
              </Pressable>
            </View>
          ) : slotTaken ? (
            <View style={styles.gap}>
              <Alert message={error} tone="warning" />
              <Pressable style={({ pressed }) => [shared.btnPrimary, pressed && shared.pressed]} onPress={onClose} accessibilityRole="button">
                <Text style={shared.btnPrimaryText}>Choisir un autre créneau</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.gap}>
              <View>
                <Text style={shared.label} nativeID="name-label">Nom complet</Text>
                <TextInput
                  style={[shared.input, fieldErrors.name && shared.inputError]}
                  value={name}
                  onChangeText={setName}
                  placeholder="Ex. Awa Koné"
                  placeholderTextColor={colors.disabledText}
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  accessibilityLabelledBy="name-label"
                  accessibilityLabel="Nom complet"
                />
                {fieldErrors.name && <Text style={shared.fieldError}>{fieldErrors.name}</Text>}
              </View>
              <View>
                <Text style={shared.label} nativeID="email-label">Adresse e-mail</Text>
                <TextInput
                  style={[shared.input, fieldErrors.email && shared.inputError]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="vous@exemple.com"
                  placeholderTextColor={colors.disabledText}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="send"
                  onSubmitEditing={submit}
                  accessibilityLabelledBy="email-label"
                  accessibilityLabel="Adresse e-mail"
                />
                {fieldErrors.email && <Text style={shared.fieldError}>{fieldErrors.email}</Text>}
              </View>
              {error !== '' && <Alert message={error} />}
              <Pressable
                style={({ pressed }) => [shared.btnPrimary, submitting && shared.disabled, pressed && shared.pressed]}
                onPress={submit}
                disabled={submitting}
                accessibilityRole="button"
                accessibilityState={{ disabled: submitting, busy: submitting }}
              >
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={shared.btnPrimaryText}>Confirmer la réservation</Text>}
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31,26,23,0.45)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 10, gap: 16 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summary: { backgroundColor: colors.accentSoft, borderRadius: 10, padding: 12, gap: 6 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  gap: { gap: 14 },
  success: { flexDirection: 'row', gap: 10, backgroundColor: colors.successSoft, padding: 12, borderRadius: 10 },
  successText: { flex: 1, color: colors.success, fontSize: 15, fontWeight: '500' },
});
