// ═══════════════════════════════════════════════════════════
// حالة القائمة الفاضية — بطاقة بإطار: أيقونة + عنوان + رسالة
// + زرار اختياري (زي «إضافة دواء» لما المريض لسه مسجلش حاجة)
//
// منقول من lib/widgets/empty_state.dart.
// ═══════════════════════════════════════════════════════════

import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from './AppButton';
import { Colors, Spacing, TextStyles } from '../lib/theme';

export default function EmptyState({ icon, title, message, buttonTitle, onButtonPress }) {
  return (
    <View style={styles.card}>
      <View style={styles.iconBox}>
        <Ionicons name={icon} size={28} color={Colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {buttonTitle && onButtonPress ? (
        <AppButton title={buttonTitle} onPress={onButtonPress} style={styles.button} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xxl,
    alignItems: 'center',
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: Spacing.radiusMd,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    ...TextStyles.cardTitle,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  message: {
    ...TextStyles.bodySecondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  button: {
    alignSelf: 'stretch',
  },
});
