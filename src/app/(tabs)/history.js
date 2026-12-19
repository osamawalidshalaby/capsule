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
import { ActivityIndicator, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { doseService, waterService, vitalService } from '../../services/api';
import { evaluateVital } from '../../lib/health';
import { isSameDay, formatArabicNumber, formatShortDate, formatWeekday } from '../../lib/utils';
import { Strings } from '../../lib/strings';
import { Colors, Shadows, Spacing, TextStyles, Fonts } from '../../lib/theme';
import { showMessage, PageWrapper, PageHeading, SectionHeader } from '../../shared/ui';

export default function HistoryScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [days, setDays] = useState([]); // لكل يوم: جرعاته ومياهه وقياساته

  const loadData = useCallback(async () => {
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

  async function refresh() {
    setRefreshing(true);
    try {
      await loadData();
    } finally {
      setRefreshing(false);
    }
  }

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
        eyebrow="دفتر المتابعة / آخر ٧ أيام"
        title={Strings.historyTitle}
        description={Strings.historyIntro}
      />

      {loading && days.length === 0 ? (
        <ActivityIndicator
          style={{ marginTop: Spacing.xxl }}
          size="large"
          color={Colors.primary}
        />
      ) : null}

      {/* ── كارت الملخص ── */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={styles.summaryIcon}>
            <Ionicons name="trending-up" size={22} color={Colors.primaryDark} />
          </View>
          <View style={styles.summaryTitleWrap}>
            <Text style={styles.summaryTitle}>التزامك بالأدوية</Text>
            <Text style={styles.summaryCaption}>آخر ٧ أيام</Text>
          </View>
          <View style={styles.percentPill}>
            <Text style={styles.percentText}>{formatArabicNumber(adherence)}٪</Text>
          </View>
        </View>

        <View style={styles.track}>
          <View style={[styles.fill, { width: `${adherence}%` }]} />
        </View>
        <Text style={styles.summaryLine}>
          {allLogs > 0
            ? `اتناولت ${formatArabicNumber(allTaken)} من ${formatArabicNumber(allLogs)} جرعة مسجلة`
            : 'لسه مفيش جرعات مسجلة في الأسبوع ده'}
        </Text>

        {/* أرقام سريعة: المياه / القياسات / تحتاج دكتور */}
        <View style={styles.statsRow}>
          <StatTile
            icon="water"
            value={`${formatArabicNumber(totalWater)} مل`}
            label="مياه"
            tone="water"
          />
          <StatTile
            icon="pulse"
            value={formatArabicNumber(vitalsCount)}
            label="قياسات"
            tone="primary"
          />
          <StatTile
            icon="medkit"
            value={formatArabicNumber(needDoctor)}
            label="تحتاج دكتور"
            tone={needDoctor > 0 ? 'danger' : 'neutral'}
          />
        </View>

        {needDoctor > 0 ? (
          <View style={styles.summaryWarning}>
            <Ionicons name="alert-circle" size={18} color={Colors.danger} />
            <Text style={styles.summaryWarningText}>
              {`${formatArabicNumber(needDoctor)} قياس محتاج زيارة دكتور`}
            </Text>
          </View>
        ) : null}
      </View>

      {/* ── يوم بيوم ── */}
      <SectionHeader title={'يوم بيوم'} />
      {days.map((day) => (
        <DayRow key={day.day.toISOString()} day={day} />
      ))}
    </PageWrapper>
  );
}

// بلاطة رقم صغيرة داخل كارت الملخص
function StatTile({ icon, value, label, tone }) {
  const palette = {
    water: { bg: Colors.waterLight, color: Colors.water },
    primary: { bg: Colors.primaryLight, color: Colors.primaryDark },
    danger: { bg: Colors.dangerLight, color: Colors.danger },
    neutral: { bg: Colors.neutralLight, color: Colors.textSecondary },
  }[tone];

  return (
    <View style={[styles.statTile, { backgroundColor: palette.bg }]}>
      <Ionicons name={icon} size={17} color={palette.color} />
      <Text style={[styles.statValue, { color: palette.color }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={1}>{label}</Text>
    </View>
  );
}

// صف اليوم — التاريخ في مربع + شرائح الأرقام
function DayRow({ day }) {
  const hasActivity = day.taken + day.skipped + day.waterMl + day.vitals.length > 0;

  return (
    <View style={[styles.dayRow, day.isToday ? styles.todayRow : null]}>
      <View style={[styles.dayDateBox, day.isToday ? styles.todayDateBox : null]}>
        <Text style={[styles.dayWeekday, day.isToday ? styles.todayText : null]}>
          {day.isToday ? 'النهاردة' : formatWeekday(day.day)}
        </Text>
        <Text style={[styles.dayShort, day.isToday ? styles.todayTextSoft : null]}>
          {formatShortDate(day.day)}
        </Text>
      </View>

      <View style={styles.dayContent}>
        {hasActivity ? (
          <View style={styles.chipsWrap}>
            <DayChip
              icon="checkmark-circle"
              color={Colors.success}
              bg={Colors.successLight}
              label={`${formatArabicNumber(day.taken)} تناولتها`}
            />
            {day.skipped > 0 ? (
              <DayChip
                icon="close-circle"
                color={Colors.warning}
                bg={Colors.warningLight}
                label={`${formatArabicNumber(day.skipped)} تخطي`}
              />
            ) : null}
            <DayChip
              icon="water"
              color={Colors.water}
              bg={Colors.waterLight}
              label={`${formatArabicNumber(day.waterMl)} مل`}
            />
            {day.vitals.length > 0 ? (
              <DayChip
                icon="pulse"
                color={Colors.primaryDark}
                bg={Colors.primaryLight}
                label={`${formatArabicNumber(day.vitals.length)} قياس`}
              />
            ) : null}
          </View>
        ) : (
          <Text style={styles.noActivity}>مفيش تسجيلات في اليوم ده</Text>
        )}
      </View>
    </View>
  );
}

function DayChip({ icon, color, bg, label }) {
  return (
    <View style={[styles.dayChip, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={14} color={color} />
      <Text style={[styles.dayChipText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
    ...Shadows.card,
  },
  summaryTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
  },
  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  summaryTitle: {
    ...TextStyles.cardTitle,
  },
  summaryCaption: {
    ...TextStyles.small,
  },
  percentPill: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  percentText: {
    fontSize: 14,
    fontFamily: Fonts.bold,
    color: '#FFFFFF',
  },
  track: {
    height: 12,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    marginTop: Spacing.lg,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primary,
  },
  summaryLine: {
    ...TextStyles.bodySecondary,
    marginTop: Spacing.sm,
  },
  statsRow: {
    flexDirection: 'row-reverse',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  statTile: {
    flex: 1,
    minWidth: 0,
    borderRadius: Spacing.radiusMd,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    marginTop: 2,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: Fonts.semiBold,
    color: Colors.textSecondary,
  },
  summaryWarning: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.dangerLight,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    marginTop: Spacing.md,
  },
  summaryWarningText: {
    ...TextStyles.body,
    color: Colors.danger,
    fontFamily: Fonts.bold,
    flexShrink: 1,
  },
  dayRow: {
    flexDirection: 'row-reverse',
    alignItems: 'stretch',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Shadows.card,
  },
  todayRow: {
    borderColor: Colors.primary,
    backgroundColor: '#FCFEFD',
  },
  dayDateBox: {
    width: 96,
    flexShrink: 0,
    backgroundColor: Colors.neutralLight,
    borderRadius: Spacing.radiusMd,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayDateBox: {
    backgroundColor: Colors.primary,
  },
  dayWeekday: {
    ...TextStyles.cardTitle,
    fontSize: 14,
    textAlign: 'center',
  },
  dayShort: {
    ...TextStyles.small,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 1,
  },
  todayText: {
    color: '#FFFFFF',
  },
  todayTextSoft: {
    color: Colors.primaryLight,
  },
  dayContent: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  chipsWrap: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: Spacing.xs + 2,
  },
  dayChip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
  },
  dayChipText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  noActivity: {
    ...TextStyles.bodySecondary,
    fontSize: 13,
  },
});
