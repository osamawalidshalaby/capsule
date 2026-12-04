// ── خريطة الصفحة ──
// المسار: /history
// يقرأ/يكتب: doseService, waterService, vitalService
// الجداول: medication_logs, water_logs, vital_measurements
// المكوّنات: PageHeading (ملخص + صفوف اليوم)

// ═══════════════════════════════════════════════════════════
// شاشة «سجل الالتزام» — دفتر المتابعة لآخر ٧ أيام
//
// منقولة من lib/screens/history/history_screen.dart في فلاتر.
// بتجمع سجل الجرعات والمياه والقياسات للأسبوع الماضي وتعرضه
// يوم بيوم بأرقام عربية، مع ملخص نسبة الالتزام في الأول.
// ═══════════════════════════════════════════════════════════

import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as doseService from '../../services/doseService';
import * as waterService from '../../services/waterService';
import * as vitalService from '../../services/vitalService';
import { evaluateVital } from '../../lib/vitalsEvaluator';
import { isSameDay, formatArabicNumber, formatShortDate, formatWeekday } from '../../lib/dateTime';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, TextStyles, Fonts } from '../../lib/theme';
import { showMessage } from '../../shared/showMessage';
import { PageWrapper, PageHeading } from '../../shared/PageWrapper';

export default function HistoryScreen() {
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState([]); // لكل يوم: جرعاته ومياهه وقياساته

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const today = new Date();
      const weekAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);

      // الاستعلامات الثلاثة في نفس الوقت
      const [logs, waterLogs, vitals] = await Promise.all([
        doseService.fetchLogsBetween(weekAgo, today),
        waterService.fetchLogsBetween(weekAgo, today),
        vitalService.fetchBetween(weekAgo, today),
      ]);

      // بنبني صف لكل يوم من آخر ٧ أيام — من الأقدم للأحدث
      const result = [];
      for (let i = 0; i < 7; i++) {
        const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
        const dayLogs = logs.filter((log) => isSameDay(new Date(log.scheduled_at), day));
        const dayWater = waterLogs
          .filter((log) => isSameDay(new Date(log.logged_at), day))
          .reduce((sum, log) => sum + log.amount_ml, 0);
        const dayVitals = vitals.filter((v) => isSameDay(new Date(v.measured_at), day));

        result.push({
          day,
          isToday: isSameDay(day, today),
          taken: dayLogs.filter((log) => log.status === 'taken').length,
          skipped: dayLogs.filter((log) => log.status === 'skipped').length,
          waterMl: dayWater,
          vitals: dayVitals,
        });
      }
      setDays(result);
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

  // الملخص: نسبة الجرعات المسجلة اللي اتناولت فعلاً
  const allLogs = days.reduce((sum, day) => sum + day.taken + day.skipped, 0);
  const allTaken = days.reduce((sum, day) => sum + day.taken, 0);
  const adherence = allLogs > 0 ? Math.round((allTaken / allLogs) * 100) : 0;
  const totalWater = days.reduce((sum, day) => sum + day.waterMl, 0);
  const vitalsCount = days.reduce((sum, day) => sum + day.vitals.length, 0);
  const needDoctor = days.reduce(
    (sum, day) => sum + day.vitals.filter((v) => evaluateVital(v).needsDoctorVisit).length,
    0
  );

  return (
    <PageWrapper
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
    >
      <PageHeading
        eyebrow="دفتر المتابعة / آخر ٧ أيام"
        title={Strings.historyTitle}
        description={Strings.historyEmptyMessage}
      />

      {/* ── كارت الملخص ── */}
      <View style={styles.summary}>
        <Text style={styles.summaryHeadline}>
          {formatArabicNumber(adherence)}٪ من الجرعات المسجلة تم تناولها
        </Text>
        <Text style={styles.summaryLine}>
          {'مياه ' + formatArabicNumber(totalWater) + ' مل · قياسات ' + formatArabicNumber(vitalsCount)}
        </Text>
        {needDoctor > 0 ? (
          <Text style={styles.summaryWarning}>
            {formatArabicNumber(needDoctor)} قياس محتاج زيارة دكتور
          </Text>
        ) : null}
      </View>

      {/* ── يوم بيوم ── */}
      <Text style={styles.sectionTitle}>{'يوم بيوم'}</Text>
      {days.map((day) => (
        <View key={day.day.toISOString()} style={[styles.dayRow, day.isToday ? styles.today : null]}>
          <View style={styles.dayDate}>
            <Text style={styles.dayWeekday}>{formatWeekday(day.day)}</Text>
            <Text style={styles.dayShort}>{formatShortDate(day.day)}</Text>
          </View>
          <View style={styles.dayCounts}>
            <Text style={styles.countText}>
              {'تم تناولها: ' + formatArabicNumber(day.taken) + ' · تخطي: ' + formatArabicNumber(day.skipped)}
            </Text>
            <Text style={styles.countText}>
              {'مياه: ' + formatArabicNumber(day.waterMl) + ' مل'}
            </Text>
            {day.vitals.length > 0 ? (
              <Text style={styles.countText}>
                {'قياسات: ' + formatArabicNumber(day.vitals.length)}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </PageWrapper>
  );
}

const styles = StyleSheet.create({
  summary: {
    backgroundColor: Colors.primaryLight,
    borderRightWidth: 3,
    borderRightColor: Colors.primaryDark,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.xl,
  },
  summaryHeadline: {
    fontSize: 19,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
  summaryLine: {
    ...TextStyles.bodySecondary,
    marginTop: Spacing.sm,
  },
  summaryWarning: {
    ...TextStyles.body,
    color: Colors.danger,
    marginTop: Spacing.sm,
    fontFamily: Fonts.bold,
  },
  sectionTitle: {
    ...TextStyles.heading,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  dayRow: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  today: {
    backgroundColor: Colors.warningLight,
    borderColor: Colors.warning,
  },
  dayDate: {
    width: 110,
    flexShrink: 0,
  },
  dayWeekday: {
    ...TextStyles.cardTitle,
  },
  dayShort: {
    ...TextStyles.small,
  },
  dayCounts: {
    flex: 1,
    minWidth: 0,
  },
  countText: {
    ...TextStyles.bodySecondary,
  },
});
