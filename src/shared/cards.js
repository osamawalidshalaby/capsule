// كروت مشتركة بين أكثر من صفحة: كارت الموعد + شارة حالة القياس
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatusBadge } from './ui';
import { Colors, Shadows, Spacing, TextStyles, Fonts } from '../lib/theme';
import { formatWeekday, formatShortDate, formatArabicNumber, formatDateTimeTime } from '../lib/utils';
import { Strings } from '../lib/strings';

// ── كارت الموعد ──
export function AppointmentCard({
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
    <View style={appointmentCardStyles.card}>
      {/* رأس الورقة — التاريخ + الساعة */}
      <View style={appointmentCardStyles.header}>
        <View style={appointmentCardStyles.headerDate}>
          <View style={appointmentCardStyles.dayChip}>
            <Text style={appointmentCardStyles.dayText}>{formatArabicNumber(date.getDate())}</Text>
          </View>
          <View style={appointmentCardStyles.headerDateText}>
            <Text style={TextStyles.cardTitle}>{formatWeekday(date)}</Text>
            <Text style={TextStyles.bodySecondary}>{formatShortDate(date)}</Text>
          </View>
        </View>

        <View style={appointmentCardStyles.timePill}>
          <Ionicons name="time-outline" size={16} color={Colors.primaryDark} />
          <Text style={appointmentCardStyles.time}>{formatDateTimeTime(date)}</Text>
        </View>
      </View>

      {/* جسم الورقة */}
      <View style={appointmentCardStyles.body}>
        <Text style={appointmentCardStyles.doctorName}>{appointment.doctor_name}</Text>
        {appointment.specialty && appointment.specialty.length > 0 ? (
          <View style={appointmentCardStyles.specialtyRow}>
            <Ionicons name="medkit-outline" size={16} color={Colors.textSecondary} />
            <Text style={TextStyles.bodySecondary}>{appointment.specialty}</Text>
          </View>
        ) : null}
        {appointment.location && appointment.location.length > 0 ? (
          <View style={appointmentCardStyles.locationRow}>
            <Ionicons name="location-outline" size={19} color={Colors.primaryDark} />
            <Text style={appointmentCardStyles.locationText}>{appointment.location}</Text>
          </View>
        ) : null}
        {appointment.notes && appointment.notes.length > 0 ? (
          <View style={appointmentCardStyles.notesBox}>
            <Ionicons name="document-text-outline" size={17} color={Colors.textSecondary} />
            <Text style={appointmentCardStyles.notesText}>{appointment.notes}</Text>
          </View>
        ) : null}

        <StatusBadge
          label={badgeLabel}
          color={badgeColor}
          backgroundColor={badgeBg}
          style={{ marginTop: Spacing.md }}
        />

        {hasActions ? (
          <>
            <View style={appointmentCardStyles.divider} />
            <View style={appointmentCardStyles.actionsRow}>
              {onToggleCompleted ? (
                <Pressable
                  onPress={onToggleCompleted}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    appointmentCardStyles.confirmButton,
                    pressed ? appointmentCardStyles.pressed : null,
                  ]}
                >
                  <Ionicons
                    name={completed ? 'undo' : 'checkmark-done'}
                    size={18}
                    color={Colors.primaryDark}
                  />
                  <Text style={appointmentCardStyles.confirmText}>
                    {completed ? 'إلغاء تأكيد الكشف' : 'تأكيد الكشف'}
                  </Text>
                </Pressable>
              ) : null}
              {onEdit ? (
                <Pressable
                  onPress={onEdit}
                  accessibilityRole="button"
                  style={({ pressed }) => [appointmentCardStyles.iconButton, pressed ? appointmentCardStyles.pressed : null]}
                >
                  <Ionicons name="create-outline" size={20} color={Colors.primaryDark} />
                  <Text style={appointmentCardStyles.actionText}>{'تعديل'}</Text>
                </Pressable>
              ) : null}
              {onDelete ? (
                <Pressable
                  onPress={onDelete}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    appointmentCardStyles.iconButton,
                    appointmentCardStyles.deleteButton,
                    pressed ? appointmentCardStyles.pressed : null,
                  ]}
                >
                  <Ionicons name="trash-outline" size={19} color={Colors.danger} />
                  <Text style={[appointmentCardStyles.actionText, { color: Colors.danger }]}>{'حذف'}</Text>
                </Pressable>
              ) : null}
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

const appointmentCardStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  header: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopLeftRadius: Spacing.radiusLg,
    borderTopRightRadius: Spacing.radiusLg,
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
  headerDateText: {
    flexShrink: 1,
  },
  dayChip: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Spacing.radiusMd,
    minWidth: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    ...TextStyles.screenTitle,
    color: Colors.surface,
    fontSize: 23,
  },
  timePill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  time: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
  body: {
    padding: Spacing.lg,
  },
  doctorName: {
    ...TextStyles.heading,
  },
  specialtyRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: 2,
  },
  locationRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  locationText: {
    ...TextStyles.body,
    flexShrink: 1,
  },
  notesBox: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.neutralLight,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    marginTop: Spacing.md,
  },
  notesText: {
    ...TextStyles.bodySecondary,
    flexShrink: 1,
    lineHeight: 21,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSoft,
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  actionsRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  confirmButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    height: Spacing.touchMin,
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.md,
  },
  confirmText: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
  iconButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    height: Spacing.touchMin,
    backgroundColor: Colors.neutralLight,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.md,
  },
  deleteButton: {
    backgroundColor: Colors.dangerLight,
  },
  actionText: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
  pressed: {
    opacity: 0.8,
  },
});

// ── حالة القياس ──
function levelColor(level) {
  if (level === 'normal') return Colors.success;
  if (level === 'critical' || level === 'lowCritical') return Colors.danger;
  return Colors.warning; // slightlyHigh / high / low
}

function levelBg(level) {
  if (level === 'normal') return Colors.successLight;
  if (level === 'critical' || level === 'lowCritical') return Colors.dangerLight;
  return Colors.warningLight;
}

function levelIcon(level) {
  if (level === 'normal') return 'checkmark-circle';
  if (level === 'critical' || level === 'lowCritical') return 'warning';
  return 'alert-circle';
}

export function VitalStatusBadge({ level, label }) {
  return (
    <StatusBadge
      label={label}
      color={levelColor(level)}
      backgroundColor={levelBg(level)}
    />
  );
}

// الكارت اللي بيظهر في نافذة النتيجة بعد حفظ القياس
// status: { level, headline, advice, needsDoctorVisit, isEmergency }
export function VitalResultCard({ status }) {
  const color = levelColor(status.level);
  return (
    <View style={[vitalStatusStyles.card, { backgroundColor: levelBg(status.level), borderColor: color }]}>
      <View style={vitalStatusStyles.headRow}>
        <View style={[vitalStatusStyles.iconCircle, { backgroundColor: Colors.surface }]}>
          <Ionicons name={levelIcon(status.level)} size={28} color={color} />
        </View>
        <Text style={[vitalStatusStyles.headline, { color }]}>{status.headline}</Text>
      </View>

      {status.isEmergency ? (
        <View style={[vitalStatusStyles.flag, { backgroundColor: Colors.dangerLight }]}>
          <Ionicons name="medkit" size={18} color={Colors.danger} />
          <Text style={[vitalStatusStyles.flagText, { color: Colors.danger }]}>
            {Strings.emergencyBadge}
          </Text>
        </View>
      ) : null}
      {status.needsDoctorVisit && !status.isEmergency ? (
        <View style={[vitalStatusStyles.flag, { backgroundColor: Colors.warningLight }]}>
          <Ionicons name="person" size={18} color={Colors.warning} />
          <Text style={[vitalStatusStyles.flagText, { color: Colors.warning }]}>
            {Strings.visitDoctorBadge}
          </Text>
        </View>
      ) : null}

      <View style={vitalStatusStyles.adviceBox}>
        <Text style={vitalStatusStyles.advice}>{status.advice}</Text>
      </View>
      <Text style={vitalStatusStyles.hint}>{Strings.measureAgainHint}</Text>
    </View>
  );
}

const vitalStatusStyles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
  },
  headRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: Spacing.radiusFull,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    fontSize: 21,
    fontFamily: Fonts.bold,
    flex: 1,
    lineHeight: 29,
  },
  flag: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginTop: Spacing.lg,
    alignSelf: 'stretch',
  },
  flagText: {
    fontSize: 16,
    fontFamily: Fonts.bold,
  },
  adviceBox: {
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.lg,
    marginTop: Spacing.lg,
  },
  advice: {
    ...TextStyles.body,
    lineHeight: 24,
  },
  hint: {
    ...TextStyles.small,
    marginTop: Spacing.md,
    lineHeight: 20,
  },
});
