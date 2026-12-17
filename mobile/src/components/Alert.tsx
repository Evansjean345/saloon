import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';
import { colors, shared } from '../theme';

const tones = {
  error: { bg: colors.dangerSoft, fg: colors.danger },
  warning: { bg: colors.warningSoft, fg: colors.warning },
};

export function Alert({ message, tone = 'error' }: { message: string; tone?: keyof typeof tones }) {
  const { bg, fg } = tones[tone];
  return (
    <View style={[shared.alert, { backgroundColor: bg }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle-outline" size={20} color={fg} />
      <Text style={[shared.alertText, { color: fg }]}>{message}</Text>
    </View>
  );
}
