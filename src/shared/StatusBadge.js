// ═══════════════════════════════════════════════════════════
// شريحة الحالة — البيل الصغير (تم تناولها / متأخرة / موعد جاي...)
//
// منقول من lib/widgets/status_badge.dart.
// ═══════════════════════════════════════════════════════════

import { StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing, TextStyles } from '../lib/theme';

export default function StatusBadge({ label, color, backgroundColor, style }) {
  return (
    <View style={[styles.badge, { backgroundColor: backgroundColor || Colors.neutralLight }, style]}>
      <Text style={[styles.text, { color: color || Colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    alignSelf: 'flex-start',
  },
  text: {
    ...TextStyles.badge,
    color: Colors.textSecondary,
  },
});
