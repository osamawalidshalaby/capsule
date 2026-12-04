// ═══════════════════════════════════════════════════════════
// شرائح اختيار الأمراض المزمنة — المستخدمة في الإعدادات والتسجيل
// ═══════════════════════════════════════════════════════════

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Fonts } from '../../../lib/theme';

export default function ConditionChips({ conditions, selected, onToggle }) {
  return (
    <View style={styles.row}>
      {conditions.map((condition) => {
        const isSelected = selected.includes(condition.key);
        return (
          <Pressable
            key={condition.key}
            onPress={() => onToggle(condition.key)}
            style={[styles.chip, isSelected ? styles.chipSelected : null]}
          >
            <Ionicons
              name={condition.icon}
              size={18}
              color={isSelected ? Colors.primaryDark : Colors.textSecondary}
            />
            <Text style={[styles.chipText, isSelected ? styles.chipTextSelected : null]}>
              {condition.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    height: 44,
  },
  chipSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 15,
    fontFamily: Fonts.semiBold,
    color: Colors.textSecondary,
  },
  chipTextSelected: {
    color: Colors.primaryDark,
  },
});
