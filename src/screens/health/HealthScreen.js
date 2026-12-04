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
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import * as vitalService from '../../services/vitalService';
import { evaluateVital, vitalShortLabel } from '../../lib/vitalsEvaluator';
import { adviceForConditions, generalHealthTips } from '../../lib/healthAdvice';
import { CONDITION_TO_TYPE } from '../../lib/conditions';
import { formatDateTimeTime, formatArabicNumber } from '../../lib/dateTime';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, TextStyles, Fonts } from '../../lib/theme';
import { showMessage } from '../../shared/showMessage';
import { PageWrapper, PageHeading } from '../../shared/PageWrapper';
import AppButton from '../../shared/AppButton';
import SectionHeader from '../../shared/SectionHeader';
import { VitalStatusBadge } from '../../shared/VitalStatusBadge';

export default function HealthScreen() {
  const router = useRouter();
  const { conditions } = useAuth();
  const [measurements, setMeasurements] = useState([]);

  const loadData = useCallback(async () => {
    try {
      setMeasurements(await vitalService.fetchRecent(30));
    } catch (error) {
      showMessage(Strings.errorGeneric);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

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
    <PageWrapper>
      <PageHeading
        eyebrow={Strings.healthEyebrow}
        title={Strings.healthTitle}
        description={Strings.healthIntro}
      />

      <AppButton
        title={Strings.addMeasurement}
        onPress={() => router.push('/measurement-form')}
      />

      {/* ── آخر قياساتك — بطاقة لكل مرض مسجل ── */}
      <SectionHeader title={Strings.latestReadings} />
      {conditions.length === 0 ? (
        <Text style={styles.hint}>{Strings.noConditionsHint}</Text>
      ) : (
        conditions.map((condition) => {
          const type = CONDITION_TO_TYPE[condition];
          const reading = latestReading(type);
          if (!reading) return null;
          return <LatestReadingCard key={condition} reading={reading} />;
        })
      )}

      {/* ── نصايح لمرضك ── */}
      <SectionHeader title={Strings.adviceSection} />
      {adviceForConditions(conditions).map((advice) => (
        <View key={advice.conditionKey} style={styles.adviceCard}>
          <Text style={TextStyles.cardTitle}>{advice.title}</Text>
          {advice.tips.map((tip) => (
            <Text key={tip} style={styles.tip}>{'• ' + tip}</Text>
          ))}
        </View>
      ))}
      <View style={styles.adviceCard}>
        <Text style={TextStyles.cardTitle}>{Strings.adviceGeneral}</Text>
        {generalHealthTips.map((tip) => (
          <Text key={tip} style={styles.tip}>{'• ' + tip}</Text>
        ))}
      </View>
      <Text style={styles.disclaimer}>{Strings.adviceDisclaimer}</Text>

      {/* ── قياسات آخر ٧ أيام ── */}
      <SectionHeader title={Strings.healthWeekSection} />
      {weekMeasurements.length === 0 ? (
        <Text style={styles.hint}>{Strings.noMeasurementsHint}</Text>
      ) : (
        weekMeasurements.map((measurement) => {
          const status = evaluateVital(measurement);
          return (
            <View key={measurement.id} style={styles.weekRow}>
              <Text style={styles.weekLabel}>{vitalShortLabel(measurement)}</Text>
              <VitalStatusBadge level={status.level} label={levelLabel(status.level)} />
              <Text style={styles.weekTime}>
                {formatDateTimeTime(new Date(measurement.measured_at))}
              </Text>
              <Pressable onPress={() => confirmDelete(measurement)} hitSlop={8}>
                <Ionicons name="trash-outline" size={20} color={Colors.danger} />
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

// بطاقة آخر قراءة — القيمة الكبيرة + الشارة
function LatestReadingCard({ reading }) {
  const status = evaluateVital(reading);
  let valueText;
  if (reading.type === 'bp') {
    valueText = `${formatArabicNumber(reading.systolic)}/${formatArabicNumber(reading.diastolic)}`;
  } else if (reading.type === 'sugar') {
    const context = reading.context === 'fasting' ? ` (${Strings.sugarFasting})` : '';
    valueText = `${formatArabicNumber(reading.value)}${context}`;
  } else {
    valueText = formatArabicNumber(reading.value);
  }

  return (
    <View style={styles.readingCard}>
      <Text style={styles.value}>{valueText}</Text>
      <VitalStatusBadge level={status.level} label={levelLabel(status.level)} />
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    ...TextStyles.bodySecondary,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  readingCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  value: {
    fontSize: 30,
    fontFamily: Fonts.extraBold,
    color: Colors.primaryDark,
  },
  adviceCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  tip: {
    ...TextStyles.body,
    marginTop: Spacing.sm,
  },
  disclaimer: {
    ...TextStyles.small,
    textAlign: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  weekRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.lg,
    height: Spacing.touchMin + 8,
    marginBottom: Spacing.sm,
  },
  weekLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    flex: 1,
    minWidth: 0,
  },
  weekTime: {
    ...TextStyles.small,
    flexShrink: 1,
    minWidth: 0,
  },
});
