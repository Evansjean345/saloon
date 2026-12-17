import { StyleSheet } from 'react-native';

// Même palette que le web (contrastes AA vérifiés).
export const colors = {
  bg: '#FBF7F2',
  surface: '#FFFFFF',
  ink: '#1F1A17',
  muted: '#6B5F57',
  border: '#E8DDD3',
  inputBorder: '#CFC2B6',
  accent: '#8A3B2E',
  accentSoft: '#F5E6DF',
  neutralSoft: '#F4EFEA',
  disabledText: '#8C8079',
  success: '#2F6B4F',
  successSoft: '#E4F1EA',
  warning: '#8A5A00',
  warningSoft: '#FBF0D9',
  danger: '#A1281D',
  dangerSoft: '#FBE5E2',
};

export const shared = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '700', color: colors.ink },
  muted: { fontSize: 14, color: colors.muted },
  label: { fontSize: 15, fontWeight: '600', color: colors.ink, marginBottom: 6 },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    backgroundColor: colors.surface,
    fontSize: 16,
    color: colors.ink,
  },
  inputError: { borderColor: colors.danger },
  fieldError: { marginTop: 4, fontSize: 13, color: colors.danger, fontWeight: '500' },
  btnPrimary: { minHeight: 50, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  btnPrimaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  btnSecondary: { minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  btnSecondaryText: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.8 },
  alert: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 10, alignItems: 'flex-start' },
  alertText: { flex: 1, fontSize: 14, fontWeight: '500' },
});
