// ═══════════════════════════════════════════════════════════
// عنوان قسم داخل الشاشة — زي «جرعات النهاردة» و «أقرب موعد دكتور»
// مع زرار اختياري على الشمال.
//
// منقول من lib/widgets/section_header.dart.
// ═══════════════════════════════════════════════════════════

import { StyleSheet, Text, View } from 'react-native';
import { Spacing, TextStyles } from '../lib/theme';

export default function SectionHeader({ title, action, style }) {
  return (
    <View style={[styles.row, style]}>
      <Text style={styles.title}>{title}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  title: {
    ...TextStyles.heading,
  },
});
