// ── خريطة الصفحة ──
// المسار: /appointments
// يقرأ/يكتب: appointmentService
// الجداول: appointments
// المكوّنات: PageHeading, AppointmentCard, EmptyState, SectionHeader

// ═══════════════════════════════════════════════════════════
// شاشة «مواعيد الدكاترة» — «دفتر الزيارات»
//
// منقولة من lib/screens/appointments/appointments_screen.dart في فلاتر.
// 3 أقسام: المواعيد القادمة / مواعيد فاتت من غير تأكيد / مواعيد اتكملت.
// أي تغيير بنعيد جدولة إشعارات المواعيد (قبل بيوم وقبل بساعة).
// ═══════════════════════════════════════════════════════════

import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { appointmentService } from '../../services/api';
import { scheduleAppointmentReminders } from '../../reminders';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, Fonts } from '../../lib/theme';
import { showMessage, PageWrapper, PageHeading, AppButton, EmptyState, SectionHeader } from '../../shared/ui';
import { AppointmentCard } from '../../shared/cards';

export default function AppointmentsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [appointments, setAppointments] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      setAppointments(await appointmentService.fetchAppointments());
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

  // بنقسم المواعيد حسب حالتها ووقتها
  const now = new Date();
  const upcoming = appointments.filter(
    (a) => !a.is_completed && new Date(a.appointment_at) > now
  );
  const pastUncertain = appointments.filter(
    (a) => !a.is_completed && new Date(a.appointment_at) <= now
  );
  const completed = appointments.filter((a) => a.is_completed);

  async function reschedule() {
    try {
      await scheduleAppointmentReminders(await appointmentService.fetchAppointments());
    } catch (error) {
      // فشل الجدولة مش بيمنع المتابعة
    }
  }

  async function toggleCompleted(appointment) {
    try {
      await appointmentService.setCompleted(appointment.id, !appointment.is_completed);
      loadData();
      reschedule();
    } catch (error) {
      showMessage(Strings.errorGeneric);
    }
  }

  function confirmDelete(appointment) {
    Alert.alert(Strings.confirmDelete, Strings.deleteAppointmentQuestion, [
      { text: Strings.cancel, style: 'cancel' },
      {
        text: Strings.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await appointmentService.deleteAppointment(appointment.id);
            showMessage(Strings.successDeleted);
            loadData();
            reschedule();
          } catch (error) {
            showMessage(Strings.errorGeneric);
          }
        },
      },
    ]);
  }

  return (
    <PageWrapper
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} />}
    >
      <PageHeading
        eyebrow="دفتر الزيارات"
        title={Strings.myAppointments}
        trailing={
          <AppButton
            title={Strings.addAppointment}
            icon="add"
            compact
            onPress={() => router.push('/appointment-form')}
          />
        }
      />

      {loading && appointments.length === 0 ? (
        <ActivityIndicator
          style={{ marginTop: Spacing.xxl }}
          size="large"
          color={Colors.primary}
        />
      ) : null}

      {!loading && appointments.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title={Strings.appointmentEmptyTitle}
          message={Strings.appointmentEmptyMessage}
          buttonTitle={Strings.addAppointment}
          onButtonPress={() => router.push('/appointment-form')}
        />
      ) : null}

      {upcoming.length > 0 ? (
        <SectionHeader
          title={Strings.upcomingAppointments}
          action={<CountPill count={upcoming.length} tone="primary" />}
        />
      ) : null}
      {upcoming.map((appointment) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          onToggleCompleted={() => toggleCompleted(appointment)}
          onEdit={() =>
            router.push({
              pathname: '/appointment-form',
              params: { id: appointment.id },
            })
          }
          onDelete={() => confirmDelete(appointment)}
        />
      ))}

      {pastUncertain.length > 0 ? (
        <SectionHeader
          title={'مواعيد فاتت من غير تأكيد'}
          action={<CountPill count={pastUncertain.length} tone="warning" />}
        />
      ) : null}
      {pastUncertain.map((appointment) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          onToggleCompleted={() => toggleCompleted(appointment)}
          onEdit={() =>
            router.push({
              pathname: '/appointment-form',
              params: { id: appointment.id },
            })
          }
          onDelete={() => confirmDelete(appointment)}
        />
      ))}

      {completed.length > 0 ? (
        <SectionHeader
          title={Strings.completedAppointments}
          action={<CountPill count={completed.length} tone="success" />}
        />
      ) : null}
      {completed.map((appointment) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          onToggleCompleted={() => toggleCompleted(appointment)}
          onEdit={() =>
            router.push({
              pathname: '/appointment-form',
              params: { id: appointment.id },
            })
          }
          onDelete={() => confirmDelete(appointment)}
        />
      ))}
    </PageWrapper>
  );
}

// عدّاد صغير جنب عنوان القسم
function CountPill({ count, tone = 'primary' }) {
  const palette = {
    primary: { bg: Colors.primaryLight, color: Colors.primaryDark },
    warning: { bg: Colors.warningLight, color: Colors.warning },
    success: { bg: Colors.successLight, color: Colors.success },
  }[tone];

  return (
    <View style={[styles.countPill, { backgroundColor: palette.bg }]}>
      <Text style={[styles.countText, { color: palette.color }]}>{count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  countPill: {
    minWidth: 30,
    height: 26,
    borderRadius: Spacing.radiusFull,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  countText: {
    fontSize: 13,
    fontFamily: Fonts.bold,
  },
});
