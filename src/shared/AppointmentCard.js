// ═══════════════════════════════════════════════════════════
// كارت الموعد — «ورقة الزيارة»: رأس ملون فيه التاريخ والساعة
// وجسم فيه اسم الدكتور والتخصص والمكان + شارة الحالة
//
// منقول من lib/widgets/appointment_card.dart.
// من غير callbacks بيشتغل معاينة للقراءة فقط (زي ما هو في الرئيسية).
// ═══════════════════════════════════════════════════════════

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StatusBadge from './StatusBadge';
import { Colors, Spacing, TextStyles, Fonts } from '../lib/theme';
import {
  formatWeekday,
  formatShortDate,
  formatArabicNumber,
  formatDateTimeTime,
} from '../lib/dateTime';

export default function AppointmentCard({
  appointment,
  onEdit,
  onDelete,
  onToggleCompleted,
}) {
  const date = new Date(appointment.appointment_at);
  const completed = appointment.is_completed;
  const past = date.getTime() <= Date.now();

  const badgeLabel = completed
    ? 'تم الكشف'
    : past
      ? 'الزيارة لسه مش مؤكدة'
      : 'موعد جاي';
  const badgeColor = completed ? Colors.success : past ? Colors.warning : Colors.primaryDark;
  const badgeBg = completed ? Colors.successLight : past ? Colors.warningLight : Colors.primaryLight;

  const hasActions = onToggleCompleted || onEdit || onDelete;

  return (
    <View style={styles.card}>
      {/* رأس الورقة — التاريخ + الساعة */}
      <View style={styles.header}>
        <View style={styles.headerDate}>
          <View style={styles.dayChip}>
            <Text style={styles.dayText}>{formatArabicNumber(date.getDate())}</Text>
          </View>
          <View>
            <Text style={TextStyles.cardTitle}>{formatWeekday(date)}</Text>
            <Text style={TextStyles.bodySecondary}>{formatShortDate(date)}</Text>
          </View>
        </View>
        <Text style={styles.time}>{formatDateTimeTime(date)}</Text>
      </View>

      {/* جسم الورقة */}
      <View style={styles.body}>
        <Text style={TextStyles.heading}>{appointment.doctor_name}</Text>
        {appointment.specialty && appointment.specialty.length > 0 ? (
          <Text style={TextStyles.bodySecondary}>{appointment.specialty}</Text>
        ) : null}
        {appointment.location && appointment.location.length > 0 ? (
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={20} color={Colors.primaryDark} />
            <Text style={TextStyles.body}>{appointment.location}</Text>
          </View>
        ) : null}
        {appointment.notes && appointment.notes.length > 0 ? (
          <Text style={TextStyles.body}>{appointment.notes}</Text>
        ) : null}

        <StatusBadge label={badgeLabel} color={badgeColor} backgroundColor={badgeBg} style={{ marginTop: Spacing.md }} />

        {hasActions ? (
          <>
            <View style={styles.divider} />
            <View style={styles.actionsRow}>
              {onToggleCompleted ? (
                <Pressable onPress={onToggleCompleted} style={styles.outlineButton}>
                  <Ionicons
                    name={completed ? 'undo' : 'checkmark-done'}
                    size={18}
                    color={Colors.primaryDark}
                  />
                  <Text style={styles.outlineText}>
                    {completed ? 'إلغاء تأكيد الكشف' : 'تأكيد الكشف'}
                  </Text>
                </Pressable>
              ) : null}
              {onEdit ? (
                <Pressable onPress={onEdit} style={styles.actionButton}>
                  <Ionicons name="create-outline" size={20} color={Colors.primaryDark} />
                  <Text style={styles.actionText}>{'تعديل'}</Text>
                </Pressable>
              ) : null}
              {onDelete ? (
                <Pressable onPress={onDelete} style={styles.actionButton}>
                  <Ionicons name="trash-outline" size={20} color={Colors.danger} />
                  <Text style={[styles.actionText, { color: Colors.danger }]}>{'حذف'}</Text>
                </Pressable>
              ) : null}
            </View>
          </>
        ) : null}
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
    overflow: 'hidden',
  },
  header: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  headerDate: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
  },
  dayChip: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Spacing.radiusSm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  dayText: {
    ...TextStyles.screenTitle,
    color: Colors.surface,
    fontSize: 24,
  },
  time: {
    ...TextStyles.heading,
    color: Colors.primaryDark,
  },
  body: {
    padding: Spacing.lg,
  },
  locationRow: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  outlineButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    height: Spacing.touchMin,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusSm,
    paddingHorizontal: Spacing.md,
  },
  outlineText: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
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
