// ── خريطة الصفحة ──
// المسار: /home
// يقرأ/يكتب: medicationService, doseService, waterService, appointmentService
// الجداول: medications, medication_schedules, medication_logs, water_logs, appointments
// المكوّنات: HomeHero, DoseCard, AppointmentCard, SectionHeader, EmptyState

// ═══════════════════════════════════════════════════════════
// الشاشة الرئيسية — جرعات النهاردة + أقرب موعد
//
// منقولة من lib/screens/home/home_screen.dart في فلاتر.
// بتجمع 3 مصادر بيانات وتحولهم لجرعات بدالة computeTodayDoses.
// ═══════════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { medicationService, doseService, appointmentService, waterService, settingsService } from '../../services/api';
import { rescheduleAllReminders } from '../../reminders';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, Shadows, Fonts, TextStyles } from '../../lib/theme';
import { showMessage, PageWrapper, SectionHeader, EmptyState, StatusBadge } from '../../shared/ui';
import { AppointmentCard } from '../../shared/cards';
import { formatArabicDate, formatArabicNumber, parseTime, timeOn, formatDateTimeTime } from '../../lib/utils';

export default function HomeScreen() {
  const router = useRouter();
  const { userId, fullName } = useAuth();

  const [loading, setLoading] = useState(false);
  const [doses, setDoses] = useState([]);
  const [hasMedications, setHasMedications] = useState(false);
  const [nextAppointment, setNextAppointment] = useState(null);
  const [waterMl, setWaterMl] = useState(0);

  // تحميل كل بيانات النهاردة — بنندها عند فتح التاب وفي الـ pull-to-refresh
  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const now = new Date();
      const [medications, schedules, todayLogs, appointments, waterToday, userSettings] =
        await Promise.all([
          medicationService.fetchMedications(),
          medicationService.fetchSchedules(),
          doseService.fetchLogsForDay(now),
          appointmentService.fetchAppointments(),
          waterService.fetchTodayLogs(),
          settingsService.fetchSettings(userId).catch(() => null),
        ]);

      setHasMedications(medications.length > 0);
      setDoses(computeTodayDoses(medications, schedules, todayLogs, now));
      setWaterMl(waterToday.reduce((sum, log) => sum + log.amount_ml, 0));

      // أقرب موعد لسه ما اتكملش ووقته جاي
      const upcoming = appointments
        .filter((a) => !a.is_completed)
        .sort((a, b) => new Date(a.appointment_at) - new Date(b.appointment_at));
      setNextAppointment(upcoming[0] ?? null);

      // إعادة جدولة كل التذكيرات مع فتح التطبيق — عشان المنبهات تفضل مسجلة
      // حتى بعد تحديث التطبيق أو قفل التطبيق من قائمة التطبيقات
      if (userSettings) {
        rescheduleAllReminders({
          userId,
          fullName,
          settings: userSettings,
          medications,
          schedules,
          appointments,
        }).catch((error) => {
          console.warn('تعذّرت إعادة جدولة التذكيرات.', error);
        });
      }
    } catch (error) {
      showMessage(Strings.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [userId, fullName]);

  // كل ما التاب يتفتح بنعيد التحميل — عشان الجرعات الجديدة تظهر
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // لما نرجع للتطبيق (مثلاً بعد الضغط على «تناولتها» في الإشعار) نحدّث الجرعات
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') loadData();
    });
    return () => subscription.remove();
  }, [loadData]);

  // تسجيل الجرعة كمتناولة أو متخطاة — upsert في medication_logs
  async function recordDose(dose, status) {
    try {
      await doseService.recordDose(userId, dose.medication.id, dose.scheduledAt, status);
      showMessage(status === 'taken' ? Strings.successMarkedTaken : Strings.successMarkedSkipped);
      loadData();
    } catch (error) {
      showMessage(Strings.errorGeneric);
    }
  }

  // الجرعات اللي لسه مسجلتش فوق، والمسجلة تحت
  const pending = doses.filter((d) => d.status === 'upcoming' || d.status === 'late');
  const recorded = doses.filter((d) => d.status === 'taken' || d.status === 'skipped');

  return (
    <PageWrapper
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
    >
      <HomeHero
        fullName={fullName}
        recordedCount={recorded.length}
        totalCount={doses.length}
        waterMl={waterMl}
        onOpenWater={() => router.push('/water')}
        onOpenSettings={() => router.push('/settings')}
      />

      <SectionHeader title={Strings.todayDoses} />

      {/* لسه مفيش أدوية خالص؟ بنقول للمستخدم يبدأ */}
      {!hasMedications && !loading ? (
        <EmptyState
          icon="medkit-outline"
          title={Strings.medicationEmptyTitle}
          message={Strings.medicationEmptyMessage}
          buttonTitle={Strings.addMedication}
          onButtonPress={() => router.push('/medication-form')}
        />
      ) : null}

      {/* الجرعات اللي لسه مسجلتش */}
      {pending.map((dose) => (
        <DoseCard
          key={dose.medication.id + dose.timeLabel}
          dose={dose}
          onTaken={() => recordDose(dose, 'taken')}
          onSkipped={() => recordDose(dose, 'skipped')}
        />
      ))}

      {/* التزمت بكل حاجة؟ برافو 👏 */}
      {hasMedications && doses.length > 0 && pending.length === 0 && !loading ? (
        <View style={styles.allDoneCard}>
          <View style={styles.allDoneIcon}>
            <Ionicons name="checkmark-done" size={22} color={Colors.success} />
          </View>
          <Text style={styles.allDone}>{Strings.allDosesTaken}</Text>
        </View>
      ) : null}

      {/* الجرعات اللي سجلها النهاردة */}
      {recorded.length > 0 ? (
        <View style={styles.recordedHeader}>
          <Ionicons name="checkmark-circle-outline" size={19} color={Colors.textSecondary} />
          <Text style={styles.recordedTitle}>الجرعات اللي سجّلتها</Text>
        </View>
      ) : null}
      {recorded.map((dose) => (
        <DoseCard
          key={dose.medication.id + dose.timeLabel}
          dose={dose}
          onTaken={() => recordDose(dose, 'taken')}
          onSkipped={() => recordDose(dose, 'skipped')}
        />
      ))}

      <SectionHeader title={Strings.nextAppointment} />
      {nextAppointment ? (
        <AppointmentCard appointment={nextAppointment} />
      ) : (
        <Pressable
          onPress={() => router.push('/appointment-form')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.noAppointmentCard, pressed ? styles.pressed : null]}
        >
          <View style={styles.noAppointmentIcon}>
            <Ionicons name="calendar-outline" size={22} color={Colors.primary} />
          </View>
          <View style={styles.noAppointmentTextWrap}>
            <Text style={styles.noAppointment}>{Strings.noUpcomingAppointment}</Text>
            <Text style={styles.noAppointmentHint}>دوس هنا لتسجيل موعد جديد</Text>
          </View>
          <Ionicons name="chevron-back" size={18} color={Colors.textSecondary} />
        </Pressable>
      )}
    </PageWrapper>
  );
}

const styles = StyleSheet.create({
  allDoneCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.successLight,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  allDoneIcon: {
    width: 40,
    height: 40,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allDone: {
    flex: 1,
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.success,
    lineHeight: 23,
  },
  recordedHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  recordedTitle: {
    fontSize: 18,
    fontFamily: Fonts.bold,
    color: Colors.textSecondary,
  },
  noAppointmentCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  pressed: {
    opacity: 0.8,
  },
  noAppointmentIcon: {
    width: 44,
    height: 44,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noAppointmentTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  noAppointment: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
  },
  noAppointmentHint: {
    fontSize: 13,
    fontFamily: Fonts.regular,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});

// ── كارت الترحيب ──
function HomeHero({
  fullName,
  recordedCount,
  totalCount,
  waterMl,
  onOpenWater,
  onOpenSettings,
}) {
  const hour = new Date().getHours();
  const greeting = hour >= 17 ? Strings.goodEvening : Strings.goodMorning;
  // بناخد أول كلمة من الاسم — «محمود أحمد» → «محمود»
  const firstName = fullName.trim().split(/\s+/)[0] || '';
  const progress = totalCount > 0 ? Math.min(recordedCount / totalCount, 1) : 0;

  return (
    <View style={heroStyles.heroWrap}>
      <View style={heroStyles.hero}>
        {/* دوائر خفيفة للعمق في الخلفية */}
        <View style={heroStyles.decorCircleOne} />
        <View style={heroStyles.decorCircleTwo} />

        {/* التاريخ + زرار الإعدادات */}
        <View style={heroStyles.topRow}>
          <View style={heroStyles.datePill}>
            <Ionicons name="calendar-outline" size={15} color="#FFFFFF" />
            <Text style={heroStyles.date}>{formatArabicDate(new Date())}</Text>
          </View>
          <Pressable
            onPress={onOpenSettings}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="الإعدادات"
            style={({ pressed }) => [heroStyles.settingsButton, pressed ? heroStyles.pressed : null]}
          >
            <Ionicons name="settings-outline" size={21} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* التحية + العداد */}
        <Text style={heroStyles.greeting}>
          {greeting}
          {firstName ? `، ${firstName}` : ''}
        </Text>
        <Text style={heroStyles.counter}>
          سجّلنا النهاردة {formatArabicNumber(recordedCount)} جرعة
          {totalCount > 0 ? ` من ${formatArabicNumber(totalCount)}` : ''}
        </Text>

        {/* شريط تقدم جرعات النهاردة */}
        {totalCount > 0 ? (
          <View style={heroStyles.progressTrack}>
            <View style={[heroStyles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
        ) : null}

        {/* شريط المياه — بيفتح تبويب المياه */}
        <Pressable
          onPress={onOpenWater}
          accessibilityRole="button"
          style={({ pressed }) => [heroStyles.waterStrip, pressed ? heroStyles.pressed : null]}
        >
          <View style={heroStyles.waterIconCircle}>
            <Ionicons name="water" size={19} color={Colors.water} />
          </View>
          <Text style={heroStyles.waterText}>
            {formatArabicNumber(waterMl)} مل مياه النهاردة
          </Text>
          <Ionicons name="chevron-back" size={18} color={Colors.water} />
        </Pressable>
      </View>
    </View>
  );
}

const heroStyles = StyleSheet.create({
  heroWrap: {
    borderRadius: 24,
    ...Shadows.raised,
  },
  hero: {
    backgroundColor: Colors.primary,
    borderRadius: 24,
    padding: Spacing.xl,
    overflow: 'hidden',
  },
  decorCircleOne: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.07)',
    top: -90,
    left: -55,
  },
  decorCircleTwo: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -45,
    right: -35,
  },
  topRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  datePill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  date: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
    color: '#FFFFFF',
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: Spacing.radiusFull,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  greeting: {
    fontSize: 25,
    fontFamily: Fonts.extraBold,
    color: '#FFFFFF',
    marginTop: Spacing.lg,
  },
  counter: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
    color: Colors.primaryLight,
    marginTop: Spacing.xs,
  },
  progressTrack: {
    height: 8,
    borderRadius: Spacing.radiusFull,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginTop: Spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Spacing.radiusFull,
    backgroundColor: '#FFFFFF',
  },
  waterStrip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusLg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    marginTop: Spacing.lg,
  },
  waterIconCircle: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.waterLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterText: {
    flex: 1,
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
});

// ── كارت الجرعة ──
function DoseCard({ dose, onTaken, onSkipped }) {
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
    <View
      style={[
        doseStyles.card,
        { borderRightColor: statusStyle.color },
        decided ? doseStyles.cardDecided : null,
      ]}
    >
      <View style={doseStyles.topRow}>
        <View style={doseStyles.timeWrap}>
          <Ionicons name="time-outline" size={17} color={Colors.primaryDark} />
          <Text style={doseStyles.time}>{dose.timeLabel}</Text>
        </View>
        <StatusBadge
          label={statusStyle.label}
          color={statusStyle.color}
          backgroundColor={statusStyle.bg}
        />
      </View>

      <Text style={doseStyles.name}>{dose.medication.name}</Text>
      {dose.medication.dosage && dose.medication.dosage.trim().length > 0 ? (
        <Text style={doseStyles.dosage}>{dose.medication.dosage}</Text>
      ) : null}

      {!decided ? (
        <View style={doseStyles.actions}>
          <Pressable
            onPress={() => record(onTaken)}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel="تناولت الجرعة"
            style={({ pressed }) => [
              doseStyles.takeButton,
              pressed ? doseStyles.pressed : null,
            ]}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                <Text style={doseStyles.takeText}>{'تناولتها'}</Text>
              </>
            )}
          </Pressable>

          <Pressable
            onPress={() => record(onSkipped)}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel="تخطي الجرعة"
            style={({ pressed }) => [
              doseStyles.skipButton,
              pressed ? doseStyles.pressed : null,
            ]}
          >
            <Ionicons name="close" size={18} color={Colors.textSecondary} />
            <Text style={doseStyles.skipText}>{'تخطي'}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const doseStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRightWidth: 4,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardDecided: {
    backgroundColor: Colors.surfaceMuted,
  },
  topRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  timeWrap: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  time: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
  name: {
    ...TextStyles.heading,
    marginTop: Spacing.sm,
  },
  dosage: {
    ...TextStyles.bodySecondary,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  takeButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primary,
    borderRadius: Spacing.radiusMd,
    height: Spacing.touchMin,
  },
  skipButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    minWidth: 96,
    backgroundColor: Colors.neutralLight,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.md,
    height: Spacing.touchMin,
  },
  pressed: {
    opacity: 0.85,
  },
  takeText: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: '#FFFFFF',
  },
  skipText: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.textSecondary,
  },
});

// ── حساب جرعات النهاردة ──
const DOSE_STATUS_STYLE = {
  upcoming: { label: Strings.doseUpcoming, bg: Colors.neutralLight, color: Colors.textSecondary },
  late: { label: Strings.doseLate, bg: Colors.warningLight, color: Colors.warning },
  taken: { label: Strings.doseTaken, bg: Colors.successLight, color: Colors.success },
  skipped: { label: Strings.doseSkipped, bg: Colors.warningLight, color: Colors.warning },
};

// المجمّع اللي بيحوّل البيانات الخام لقائمة جرعات النهاردة
// medications و schedules و todayLogs دي صفوف Supabase زي ما هي
// بيرجع قائمة مرتبة حسب الوقت: { medication, schedule, scheduledAt, status, logId, timeLabel }
function computeTodayDoses(medications, schedules, todayLogs, now) {
  const doses = [];

  for (const med of medications) {
    // بنتجاهل الأدوية المتوقفة — بتظهر في شاشة «أدويتي» بس
    if (!med.is_active) continue;

    for (const schedule of schedules) {
      // مواعيد الدواء ده بس
      if (schedule.medication_id !== med.id) continue;
      if (!schedule.is_enabled) continue;

      // بنبني وقت الجرعة النهاردة من نص "08:30"
      const t = parseTime(schedule.reminder_time);
      const scheduledAt = timeOn(now, t.hour, t.minute);

      // ندور على سجل للمستخدم عن نفس الميعاد
      let matchingLog = null;
      for (const log of todayLogs) {
        if (log.medication_id === med.id && new Date(log.scheduled_at).getTime() === scheduledAt.getTime()) {
          matchingLog = log;
          break;
        }
      }

      // تحديد الحالة: سجل؟ متأخرة؟ جاية؟
      let status;
      let logId = null;
      if (matchingLog) {
        status = matchingLog.status === 'taken' ? 'taken' : 'skipped';
        logId = matchingLog.id;
      } else if (scheduledAt.getTime() < now.getTime()) {
        status = 'late';
      } else {
        status = 'upcoming';
      }

      doses.push({
        medication: med,
        schedule,
        scheduledAt,
        status,
        logId,
        timeLabel: formatDateTimeTime(scheduledAt),
      });
    }
  }

  // ترتيب الجرعات حسب وقتها — من أول ميعاد لآخر ميعاد
  doses.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  return doses;
}
