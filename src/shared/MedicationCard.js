// ═══════════════════════════════════════════════════════════
// كارت الدواء في شاشة «أدويتي»
//
// منقول من lib/widgets/medication_card.dart:
// شارة مرقمة + الاسم والجرعة + شرائح أوقات الجرعات + ملاحظات
// + مفتاح تشغيل/إيقاف التذكير + زرار تعديل وحذف.
// ═══════════════════════════════════════════════════════════

import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, TextStyles, Fonts } from '../lib/theme';
import { formatTime12h, formatArabicNumber } from '../lib/dateTime';

export default function MedicationCard({
  medication,
  schedules,
  onToggle,
  onEdit,
  onDelete,
  indexNumber,
}) {
  // أوقات التذكير المفعلة بس — مرتبة
  const times = schedules
    .filter((s) => s.is_enabled && s.medication_id === medication.id)
    .map((s) => s.reminder_time)
    .sort();

  const status = medication.is_active ? 'التذكير مفعّل' : 'التذكير متوقف';

  return (
    <View style={styles.card}>
      {/* الرقم + الاسم */}
      <View style={styles.header}>
        <View style={styles.numberBadge}>
          <Text style={styles.numberText}>{formatArabicNumber(indexNumber)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={TextStyles.heading}>{medication.name}</Text>
          {medication.dosage && medication.dosage.length > 0 ? (
            <Text style={TextStyles.body}>{medication.dosage}</Text>
          ) : null}
        </View>
      </View>

      {/* شرائح أوقات الجرعات */}
      <View style={styles.timesRow}>
        <Text style={TextStyles.bodySecondary}>مواعيد الجرعات</Text>
        {times.length === 0 ? (
          <Text style={TextStyles.body}>مفيش وقت مسجل</Text>
        ) : (
          times.map((time) => (
            <View key={time} style={styles.timeChip}>
              <Text style={styles.timeChipText}>{formatTime12h(time)}</Text>
            </View>
          ))
        )}
      </View>

      {medication.notes && medication.notes.length > 0 ? (
        <Text style={[TextStyles.body, { marginTop: Spacing.md }]}>
          {medication.notes}
        </Text>
      ) : null}

      {/* مفتاح التذكير + زرار التعديل والحذف */}
      <View style={styles.divider} />
      <View style={styles.switchRow}>
        <Switch
          value={medication.is_active}
          onValueChange={onToggle}
          trackColor={{ true: Colors.primary, false: Colors.border }}
        />
        <Text
          style={[
            styles.switchLabel,
            { color: medication.is_active ? Colors.primaryDark : Colors.textSecondary },
          ]}
        >
          {status}
        </Text>
      </View>
      <View style={styles.actionsRow}>
        <Pressable onPress={onEdit} style={styles.actionButton}>
          <Ionicons name="create-outline" size={20} color={Colors.primaryDark} />
          <Text style={styles.actionText}>{'تعديل'}</Text>
        </Pressable>
        <Pressable onPress={onDelete} style={styles.actionButton}>
          <Ionicons name="trash-outline" size={20} color={Colors.danger} />
          <Text style={[styles.actionText, { color: Colors.danger }]}>{'حذف'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.lg,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  numberBadge: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryDark,
    borderBottomLeftRadius: 0,
    borderRadius: Spacing.radiusSm,
    paddingHorizontal: Spacing.sm,
  },
  numberText: {
    ...TextStyles.heading,
    color: Colors.surface,
  },
  timesRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  timeChip: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusSm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  timeChipText: {
    ...TextStyles.body,
    color: Colors.primaryDark,
    fontFamily: Fonts.bold,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginTop: Spacing.md,
  },
  switchRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  switchLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row-reverse',
    gap: Spacing.md,
  },
  actionButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    height: Spacing.touchMin,
  },
  actionText: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
});
