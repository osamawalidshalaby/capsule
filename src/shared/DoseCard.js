// ═══════════════════════════════════════════════════════════
// كارت جرعة النهاردة — مدخل على «حافة الدفتر»: خط + نقطة حالة
//
// منقول من lib/widgets/dose_card.dart.
// الجرعة اللي المستخدم لسه مسجلش فيها هي بس اللي فيها أزرار
// تناولتها / تخطي.
// ═══════════════════════════════════════════════════════════

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StatusBadge from './StatusBadge';
import { DOSE_STATUS_STYLE } from '../lib/doseHelper';
import { Colors, Spacing, TextStyles, Fonts } from '../lib/theme';

export default function DoseCard({ dose, onTaken, onSkipped }) {
  const [saving, setSaving] = useState(false);
  const statusStyle = DOSE_STATUS_STYLE[dose.status];
  const decided = dose.status === 'taken' || dose.status === 'skipped';

  async function record(action) {
    if (saving) return;
    setSaving(true);
    try {
      await action();
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.row}>
      {/* خط الحافة + نقطة الحالة */}
      <View style={styles.margin}>
        <View
          style={[
            styles.dot,
            { borderColor: statusStyle.color },
            decided ? { backgroundColor: statusStyle.color } : null,
          ]}
        />
      </View>

      {/* التفاصيل */}
      <View style={styles.content}>
        <View style={styles.timeRow}>
          <Text style={[styles.time, { color: Colors.primaryDark }]}>{dose.timeLabel}</Text>
          <StatusBadge
            label={statusStyle.label}
            color={statusStyle.color}
            backgroundColor={statusStyle.bg}
          />
        </View>
        <Text style={TextStyles.heading}>{dose.medication.name}</Text>
        {dose.medication.dosage && dose.medication.dosage.trim().length > 0 ? (
          <Text style={TextStyles.body}>{dose.medication.dosage}</Text>
        ) : null}

        {!decided ? (
          <View style={styles.actions}>
            <Pressable
              onPress={() => record(onTaken)}
              disabled={saving}
              style={({ pressed }) => [
                styles.takeButton,
                pressed ? styles.pressed : null,
              ]}
            >
              <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              <Text style={styles.takeText}>{'تناولتها'}</Text>
            </Pressable>
            <Pressable onPress={() => record(onSkipped)} disabled={saving}>
              <Text style={[styles.skipText, { color: Colors.primaryDark }]}>
                {'تخطي'}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse',
    marginBottom: Spacing.lg,
  },
  margin: {
    width: 20,
    alignItems: 'center',
    // خط رفيع بيقطع الكارت من فوق لتحت زي حافة الدفتر
    borderLeftWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'solid',
    justifyContent: 'flex-start',
    paddingTop: Spacing.xxl,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    backgroundColor: Colors.background,
    marginLeft: -9, // النقطة واقفة على الخط نفسه
  },
  content: {
    flex: 1,
    paddingLeft: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  timeRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    flexWrap: 'wrap',
  },
  time: {
    fontSize: 17,
    fontFamily: Fonts.bold,
  },
  actions: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  takeButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primaryDark,
    borderRadius: Spacing.radiusSm,
    paddingHorizontal: Spacing.lg,
    height: Spacing.touchMin,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  takeText: {
    fontSize: 17,
    fontFamily: Fonts.bold,
    color: Colors.surface,
  },
  skipText: {
    fontSize: 17,
    fontFamily: Fonts.bold,
    paddingHorizontal: Spacing.sm,
    height: Spacing.touchMin,
    textAlignVertical: 'center',
    textAlign: 'center',
  },
});
