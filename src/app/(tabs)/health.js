// ── خريطة الصفحة ──
// المسار: /health
// يقرأ/يكتب: vitalService
// الجداول: vital_measurements
// المكوّنات: PageHeading, AppButton, SectionHeader, VitalStatusBadge

// ═══════════════════════════════════════════════════════════
// شاشة «صحتي» — القياسات والنصايح
//
// منقولة من lib/screens/health/health_screen.dart في فلاتر.
// 3 أقسام: آخر قياساتك (لكل مرض مسجل) + نصايح لمرضك
// + قياسات آخر ٧ أيام. القياسات بتظهر حسب أمراض المستخدم
// اللي سجلها وقت التسجيل أو من الإعدادات.
// ═══════════════════════════════════════════════════════════

import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { vitalService } from '../../services/api';
import { evaluateVital, adviceForConditions, generalHealthTips, CONDITIONS, CONDITION_TO_TYPE } from '../../lib/health';
import { formatDateTimeTime, formatArabicNumber } from '../../lib/utils';
import { Strings } from '../../lib/strings';
import { Colors, Shadows, Spacing, TextStyles, Fonts } from '../../lib/theme';
import { showMessage, PageWrapper, PageHeading, AppButton, SectionHeader, StatusBadge } from '../../shared/ui';
import { VitalStatusBadge } from '../../shared/cards';

const TYPE_META = {
  bp: { icon: 'speedometer-outline', label: Strings.conditionBp },
  sugar: { icon: 'water-outline', label: Strings.conditionSugar },
  pulse: { icon: 'pulse-outline', label: Strings.conditionHeart },
};

export default function HealthScreen() {
  const router = useRouter();
  const { conditions } = useAuth();
  const [measurements, setMeasurements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setMeasurements(await vitalService.fetchRecent(30));
    } catch (error) {
      showMessage(Strings.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  async function refresh() {
    setRefreshing(true);
    try {
      await loadData();
    } finally {
      setRefreshing(false);
    }
  }

  function confirmDelete(measurement) {
    Alert.alert(Strings.confirmDelete, Strings.deleteItemQuestion, [
      { text: Strings.cancel, style: 'cancel' },
      {
        text: Strings.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await vitalService.deleteMeasurement(measurement.id);
            showMessage(Strings.successDeleted);
            loadData();
          } catch (error) {
            showMessage(Strings.errorGeneric);
          }
        },
      },
    ]);
  }

  // آخر قراءة لكل نوع قياس عند المستخدم
  function latestReading(type) {
    return measurements.find((m) => m.type === type) ?? null;
  }

  const weekMeasurements = measurements.filter((m) => {
    const age = Date.now() - new Date(m.measured_at).getTime();
    return age <= 7 * 24 * 60 * 60 * 1000;
  });

  return (
    <PageWrapper
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      <PageHeading
        eyebrow={Strings.healthEyebrow}
        title={Strings.healthTitle}
        description={Strings.healthIntro}
      />

      <AppButton
        title={Strings.addMeasurement}
        icon="add"
        onPress={() => router.push('/measurement-form')}
      />

      {loading && measurements.length === 0 ? (
        <ActivityIndicator
          style={{ marginTop: Spacing.xxl }}
          size="large"
          color={Colors.primary}
        />
      ) : null}

      {/* ── آخر قياساتك — بطاقة لكل مرض مسجل ── */}
      <SectionHeader title={Strings.latestReadings} />
      {conditions.length === 0 ? (
        <View style={styles.hintCard}>
          <Ionicons name="information-circle-outline" size={22} color={Colors.primaryDark} />
          <Text style={styles.hintText}>{Strings.noConditionsHint}</Text>
        </View>
      ) : (
        conditions.map((condition) => (
          <LatestReadingCard
            key={condition}
            conditionKey={condition}
            reading={latestReading(CONDITION_TO_TYPE[condition])}
          />
        ))
      )}

      {/* ── نصايح لمرضك ── */}
      <SectionHeader title={Strings.adviceSection} />
      {adviceForConditions(conditions).map((advice) => {
        const meta = CONDITIONS.find((c) => c.key === advice.conditionKey);
        return (
          <View key={advice.conditionKey} style={styles.adviceCard}>
            <View style={styles.adviceHeader}>
              <View style={styles.adviceIcon}>
                <Ionicons name={meta ? meta.icon : 'heart'} size={20} color={Colors.primaryDark} />
              </View>
              <Text style={styles.adviceTitle}>{advice.title}</Text>
            </View>
            {advice.tips.map((tip) => (
              <View key={tip} style={styles.tipRow}>
                <View style={styles.tipDot} />
                <Text style={styles.tip}>{tip}</Text>
              </View>
            ))}
          </View>
        );
      })}
      <View style={styles.adviceCard}>
        <View style={styles.adviceHeader}>
          <View style={styles.adviceIcon}>
            <Ionicons name="leaf-outline" size={20} color={Colors.primaryDark} />
          </View>
          <Text style={styles.adviceTitle}>{Strings.adviceGeneral}</Text>
        </View>
        {generalHealthTips.map((tip) => (
          <View key={tip} style={styles.tipRow}>
            <View style={styles.tipDot} />
            <Text style={styles.tip}>{tip}</Text>
          </View>
        ))}
      </View>
      <View style={styles.disclaimerBox}>
        <Ionicons name="shield-checkmark-outline" size={20} color={Colors.warning} />
        <Text style={styles.disclaimer}>{Strings.adviceDisclaimer}</Text>
      </View>

      {/* ── قياسات آخر ٧ أيام ── */}
      <SectionHeader
        title={Strings.healthWeekSection}
        action={
          weekMeasurements.length > 0 ? (
            <View style={styles.countPill}>
              <Text style={styles.countText}>
                {`${formatArabicNumber(weekMeasurements.length)} قياس`}
              </Text>
            </View>
          ) : null
        }
      />
      {weekMeasurements.length === 0 ? (
        <View style={styles.hintCard}>
          <Ionicons name="pulse-outline" size={22} color={Colors.primaryDark} />
          <Text style={styles.hintText}>{Strings.noMeasurementsHint}</Text>
        </View>
      ) : (
        weekMeasurements.map((measurement) => {
          const status = evaluateVital(measurement);
          const meta = TYPE_META[measurement.type] || TYPE_META.pulse;
          return (
            <View key={measurement.id} style={styles.weekRow}>
              <View style={styles.weekIcon}>
                <Ionicons name={meta.icon} size={19} color={Colors.primaryDark} />
              </View>
              <View style={styles.weekContent}>
                <Text style={styles.weekLabel}>{readingLabel(measurement)}</Text>
                <Text style={styles.weekTime}>
                  {formatDateTimeTime(new Date(measurement.measured_at))}
                </Text>
              </View>
              <VitalStatusBadge level={status.level} label={levelLabel(status.level)} />
              <Pressable
                onPress={() => confirmDelete(measurement)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="حذف القياس"
                style={({ pressed }) => [styles.deleteButton, pressed ? styles.pressed : null]}
              >
                <Ionicons name="trash-outline" size={18} color={Colors.danger} />
              </Pressable>
            </View>
          );
        })
      )}
    </PageWrapper>
  );
}

// اسم المستوى المختصر للشارة — طبيعي / عالية / واطية / طوارئ
function levelLabel(level) {
  if (level === 'normal') return Strings.vitalNormal;
  if (level === 'critical') return Strings.vitalCritical;
  if (level === 'lowCritical') return Strings.vitalLowCritical;
  if (level === 'low') return Strings.vitalLow;
  if (level === 'slightlyHigh') return Strings.vitalSlightlyHigh;
  return Strings.vitalHigh;
}

// نص القراءة المختصر بدون اسم الحالة — «ضغط ١٢٠/٨٠» أو «سكر صايم ١١٠»
function readingLabel(measurement) {
  if (measurement.type === 'bp') {
    return `ضغط ${formatArabicNumber(measurement.systolic)}/${formatArabicNumber(measurement.diastolic)}`;
  }
  if (measurement.type === 'sugar') {
    const context = measurement.context === 'fasting' ? Strings.sugarFasting : Strings.sugarRandom;
    return `سكر ${context} ${formatArabicNumber(measurement.value)}`;
  }
  return `نبض ${formatArabicNumber(measurement.value)}`;
}

// القيمة الكبيرة + الوحدة — للبطاقة العلوية
function readingValue(reading) {
  if (!reading) return { value: '—', unit: '' };
  if (reading.type === 'bp') {
    return {
      value: `${formatArabicNumber(reading.systolic)}/${formatArabicNumber(reading.diastolic)}`,
      unit: 'mmHg',
    };
  }
  if (reading.type === 'sugar') {
    return { value: formatArabicNumber(reading.value), unit: 'mg/dL' };
  }
  return { value: formatArabicNumber(reading.value), unit: 'نبضة/د' };
}

// بطاقة آخر قراءة — أيقونة + اسم المرض + القيمة الكبيرة + الشارة
function LatestReadingCard({ conditionKey, reading }) {
  const meta = CONDITIONS.find((c) => c.key === conditionKey) || CONDITIONS[0];
  const status = reading ? evaluateVital(reading) : null;
  const { value, unit } = readingValue(reading);

  return (
    <View style={styles.readingCard}>
      <View style={styles.readingIcon}>
        <Ionicons name={meta.icon} size={22} color={Colors.primaryDark} />
      </View>
      <View style={styles.readingContent}>
        <Text style={styles.readingLabel}>{meta.label}</Text>
        <View style={styles.readingValueRow}>
          <Text style={styles.value}>{value}</Text>
          {unit ? <Text style={styles.unit}>{unit}</Text> : null}
        </View>
        {reading ? (
          <Text style={styles.readingTime}>
            {`آخر قياس ${formatDateTimeTime(new Date(reading.measured_at))}`}
          </Text>
        ) : null}
      </View>
      {status ? (
        <VitalStatusBadge level={status.level} label={levelLabel(status.level)} />
      ) : (
        <StatusBadge label="مفيش قياس" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hintCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
  },
  hintText: {
    ...TextStyles.bodySecondary,
    flex: 1,
    lineHeight: 21,
  },
  readingCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
    ...Shadows.card,
  },
  readingIcon: {
    width: 46,
    height: 46,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readingContent: {
    flex: 1,
    minWidth: 0,
  },
  readingLabel: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
    color: Colors.textSecondary,
  },
  readingValueRow: {
    flexDirection: 'row-reverse',
    alignItems: 'baseline',
    gap: Spacing.xs,
    marginTop: 2,
  },
  value: {
    fontSize: 28,
    fontFamily: Fonts.extraBold,
    color: Colors.primaryDark,
  },
  unit: {
    fontSize: 12,
    fontFamily: Fonts.semiBold,
    color: Colors.textSecondary,
  },
  readingTime: {
    ...TextStyles.small,
    marginTop: 2,
  },
  adviceCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  adviceHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  adviceIcon: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adviceTitle: {
    ...TextStyles.cardTitle,
    flex: 1,
  },
  tipRow: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginTop: 8,
  },
  tip: {
    ...TextStyles.body,
    flex: 1,
    lineHeight: 24,
  },
  disclaimerBox: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.warningLight,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    marginTop: Spacing.xs,
  },
  disclaimer: {
    ...TextStyles.small,
    flex: 1,
    lineHeight: 20,
  },
  countPill: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  countText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
  weekRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    marginBottom: Spacing.sm,
    ...Shadows.card,
  },
  weekIcon: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekContent: {
    flex: 1,
    minWidth: 0,
  },
  weekLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
  },
  weekTime: {
    ...TextStyles.small,
    marginTop: 1,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
