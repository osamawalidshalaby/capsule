// ═══════════════════════════════════════════════════════════
// الزرار الموحد في التطبيق كله
//
// منقول من lib/widgets/app_button.dart — 4 أشكال:
//   primary  → الأخضر البترولي (الزرار الرئيسي)
//   secondary→ أبيض بإطار (زرار ثانوي)
//   danger   → أحمر (حذف وخروج)
//   ghost    → شفاف بنص ملون (روابط)
// ═══════════════════════════════════════════════════════════

import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { Colors, Spacing, TextStyles } from '../lib/theme';

const VARIANTS = {
  primary: { bg: Colors.primary, text: '#FFFFFF', border: null },
  secondary: { bg: Colors.surface, text: Colors.primary, border: Colors.border },
  danger: { bg: Colors.danger, text: '#FFFFFF', border: null },
  ghost: { bg: 'transparent', text: Colors.primary, border: null },
};

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}) {
  const colors = VARIANTS[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.bg },
        colors.border ? { borderWidth: 1, borderColor: colors.border } : null,
        pressed ? styles.pressed : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <Text style={[styles.text, { color: colors.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 52px زي فلاتر — مساحة ضغط كبيرة مريحة لكبار السن
  button: {
    height: 52,
    borderRadius: Spacing.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  pressed: {
    opacity: 0.85,
  },
  text: {
    ...TextStyles.button,
  },
});
