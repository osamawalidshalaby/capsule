// ═══════════════════════════════════════════════════════════
// شارة + كارت نتيجة تقييم القراءة الصحية
//
// منقول من lib/widgets/vital_status_badge.dart:
//   VitalStatusBadge → البيل الصغير (طبيعي / عالية / طوارئ...)
//   VitalResultCard  → الكارت الكبير في نافذة النتيجة بعد الحفظ
//
// ألوان المستويات:
//   normal → أخضر | slightlyHigh/high/low → برتقالي | critical/lowCritical → أحمر
// ═══════════════════════════════════════════════════════════

import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StatusBadge from './StatusBadge';
import { Colors, Spacing, TextStyles, Fonts } from '../lib/theme';
import { Strings } from '../lib/strings';

// لون كل مستوى قراءة
function levelColor(level) {
  if (level === 'normal') return Colors.success;
  if (level === 'critical' || level === 'lowCritical') return Colors.danger;
  return Colors.warning; // slightlyHigh / high / low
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
      backgroundColor={
        level === 'normal' ? Colors.successLight : level === 'critical' || level === 'lowCritical' ? Colors.dangerLight : Colors.warningLight
      }
    />
  );
}

// الكارت اللي بيظهر في نافذة النتيجة بعد حفظ القياس
// status: { level, headline, advice, needsDoctorVisit, isEmergency }
export function VitalResultCard({ status }) {
  const color = levelColor(status.level);
  return (
    <View style={styles.card}>
      <View style={styles.headRow}>
        <Ionicons name={levelIcon(status.level)} size={28} color={color} />
        <Text style={[styles.headline, { color }]}>{status.headline}</Text>
      </View>

      {status.isEmergency ? (
        <View style={[styles.flag, { backgroundColor: Colors.dangerLight }]}>
          <Ionicons name="medkit" size={18} color={Colors.danger} />
          <Text style={[styles.flagText, { color: Colors.danger }]}>
            {Strings.emergencyBadge}
          </Text>
        </View>
      ) : null}
      {status.needsDoctorVisit && !status.isEmergency ? (
        <View style={[styles.flag, { backgroundColor: Colors.warningLight }]}>
          <Ionicons name="person" size={18} color={Colors.warning} />
          <Text style={[styles.flagText, { color: Colors.warning }]}>
            {Strings.visitDoctorBadge}
          </Text>
        </View>
      ) : null}

      <Text style={[TextStyles.body, { marginTop: Spacing.lg }]}>{status.advice}</Text>
      <Text style={[TextStyles.small, { marginTop: Spacing.lg }]}>
        {Strings.measureAgainHint}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
  },
  headRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
  },
  headline: {
    fontSize: 22,
    fontFamily: Fonts.bold,
    flex: 1,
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
});
