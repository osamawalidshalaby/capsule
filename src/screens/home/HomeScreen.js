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

import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import * as medicationService from '../../services/medicationService';
import * as doseService from '../../services/doseService';
import * as appointmentService from '../../services/appointmentService';
import * as waterService from '../../services/waterService';
import { computeTodayDoses } from '../../lib/doseHelper';
import { Strings } from '../../lib/strings';
import { Colors, Fonts } from '../../lib/theme';
import { showMessage } from '../../shared/showMessage';
import { PageWrapper } from '../../shared/PageWrapper';
import HomeHero from './components/HomeHero';
import DoseCard from '../../shared/DoseCard';
import AppointmentCard from '../../shared/AppointmentCard';
import SectionHeader from '../../shared/SectionHeader';
import EmptyState from '../../shared/EmptyState';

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
      const [medications, schedules, todayLogs, appointments, waterToday] =
        await Promise.all([
          medicationService.fetchMedications(),
          medicationService.fetchSchedules(),
          doseService.fetchLogsForDay(now),
          appointmentService.fetchAppointments(),
          waterService.fetchTodayLogs(),
        ]);

      setHasMedications(medications.length > 0);
      setDoses(computeTodayDoses(medications, schedules, todayLogs, now));
      setWaterMl(waterToday.reduce((sum, log) => sum + log.amount_ml, 0));

      // أقرب موعد لسه ما اتكملش ووقته جاي
      const upcoming = appointments
        .filter((a) => !a.is_completed)
        .sort((a, b) => new Date(a.appointment_at) - new Date(b.appointment_at));
      setNextAppointment(upcoming[0] ?? null);
    } catch (error) {
      showMessage(Strings.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // كل ما التاب يتفتح بنعيد التحميل — عشان الجرعات الجديدة تظهر
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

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
        <Text style={styles.allDone}>{Strings.allDosesTaken}</Text>
      ) : null}

      {/* الجرعات اللي سجلها النهاردة */}
      {recorded.length > 0 ? (
        <Text style={styles.recordedTitle}>الجرعات اللي سجّلتها</Text>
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
        <Text style={styles.noAppointment}>{Strings.noUpcomingAppointment}</Text>
      )}
    </PageWrapper>
  );
}

const styles = StyleSheet.create({
  allDone: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.success,
    textAlign: 'center',
    marginTop: 8,
  },
  recordedTitle: {
    fontSize: 17,
    fontFamily: Fonts.bold,
    color: Colors.textSecondary,
    marginTop: 16,
    marginBottom: 12,
  },
  noAppointment: {
    fontSize: 15,
    fontFamily: Fonts.regular,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
});
