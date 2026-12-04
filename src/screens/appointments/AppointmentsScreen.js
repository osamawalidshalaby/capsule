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
import {
  Alert,
  RefreshControl,
  Text,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import * as appointmentService from '../../services/appointmentService';
import { scheduleAppointmentReminders } from '../../reminders';
import { Strings } from '../../lib/strings';
import { Spacing, TextStyles } from '../../lib/theme';
import { showMessage } from '../../shared/showMessage';
import { PageWrapper, PageHeading } from '../../shared/PageWrapper';
import AppButton from '../../shared/AppButton';
import AppointmentCard from '../../shared/AppointmentCard';
import EmptyState from '../../shared/EmptyState';
import SectionHeader from '../../shared/SectionHeader';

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
            onPress={() => router.push('/appointment-form')}
            style={{ height: 44, paddingHorizontal: Spacing.lg }}
          />
        }
      />

      {loading ? <Text style={TextStyles.bodySecondary}>{Strings.loading}</Text> : null}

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
        <SectionHeader title={Strings.upcomingAppointments} />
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
        <SectionHeader title={'مواعيد فاتت من غير تأكيد'} />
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
        <SectionHeader title={Strings.completedAppointments} />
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
