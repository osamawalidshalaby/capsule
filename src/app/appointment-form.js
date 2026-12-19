// ── خريطة الصفحة ──
// المسار: /appointment-form?id=...
// يقرأ/يكتب: appointmentService, reminders
// الجداول: appointments
// المكوّنات: AppTextField, AppButton (منتقي التاريخ/الوقت من النظام)

// ═══════════════════════════════════════════════════════════
// فورم موعد جديد / تعديل موعد — «ميعاد الكشف»
//
// منقول من lib/screens/appointment_form_screen.dart في فلاتر.
// سطرين اختيار: التاريخ والساعة بمنتقي النظام الجاهز.
// بعد الحفظ بنعيد جدولة إشعارات المواعيد (قبل بيوم وقبل بساعة).
// ═══════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { appointmentService } from '../services/api';
import { scheduleAppointmentReminders } from '../reminders';
import { formatShortDate, formatTime12h, toHHMM, required } from '../lib/utils';
import { Strings } from '../lib/strings';
import { Colors, Spacing, TextStyles, Fonts } from '../lib/theme';
import { showMessage, PageWrapper, ScreenHeader, AppTextField, AppButton } from '../shared/ui';

export default function AppointmentFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { userId } = useAuth();
  const isEdit = Boolean(id);

  // الافتراضي: بكرة الساعة 10:00 — نفس فلاتر
  const defaultWhen = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    return tomorrow;
  };

  const [doctorName, setDoctorName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [when, setWhen] = useState(defaultWhen());
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // وضع التعديل: بنحمل الموعد من القاعدة
  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const appointments = await appointmentService.fetchAppointments();
        const appt = appointments.find((a) => a.id === id);
        if (appt) {
          setDoctorName(appt.doctor_name);
          setSpecialty(appt.specialty);
          setLocation(appt.location);
          setNotes(appt.notes);
          setWhen(new Date(appt.appointment_at));
        }
      } catch (error) {
        showMessage(Strings.errorGeneric);
      }
    })();
  }, [isEdit, id]);

  function pickDate() {
    DateTimePickerAndroid.open({
      value: when,
      mode: 'date',
      onChange: (_event, picked) => {
        if (!picked) return;
        // بنحافظ على الساعة اللي كانت متختارة
        const next = new Date(picked);
        next.setHours(when.getHours(), when.getMinutes());
        setWhen(next);
        // وبعدها بنفتح منتقي الساعة — خطوتين زي فلاتر
        DateTimePickerAndroid.open({
          value: next,
          mode: 'time',
          is24Hour: false,
          onChange: (_event2, pickedTime) => {
            if (!pickedTime) return;
            const final = new Date(next);
            final.setHours(pickedTime.getHours(), pickedTime.getMinutes());
            setWhen(final);
          },
        });
      },
    });
  }

  async function save() {
    if (busy) return;
    const nameError = required(doctorName, 'اكتب اسم الدكتور');
    setErrors({ doctorName: nameError });
    if (nameError) return;

    setBusy(true);
    try {
      const appointment = {
        doctor_name: doctorName.trim(),
        specialty: specialty.trim(),
        location: location.trim(),
        notes: notes.trim(),
        appointment_at: when.toISOString(),
        is_completed: false,
      };

      if (isEdit) {
        const appointments = await appointmentService.fetchAppointments();
        const existing = appointments.find((a) => a.id === id);
        await appointmentService.updateAppointment({
          ...existing,
          ...appointment,
        });
      } else {
        await appointmentService.addAppointment(userId, appointment);
      }

      await scheduleAppointmentReminders(await appointmentService.fetchAppointments());
      showMessage(Strings.successSaved);
      router.back();
    } catch (error) {
      showMessage(Strings.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageWrapper>
      <ScreenHeader
        title={isEdit ? Strings.editAppointment : Strings.addAppointment}
        subtitle="سجّل ميعاد الكشف وهنفكرك قبلها"
      />

      <Text style={styles.section}>{'ميعاد الكشف'}</Text>
      <View style={styles.whenCard}>
        <Pressable
          onPress={pickDate}
          accessibilityRole="button"
          style={({ pressed }) => [styles.pickerRow, pressed ? styles.pressed : null]}
        >
          <View style={styles.pickerIcon}>
            <Ionicons name="calendar-outline" size={20} color={Colors.primaryDark} />
          </View>
          <Text style={styles.pickerLabel}>{Strings.appointmentDateLabel}</Text>
          <Text style={styles.pickerValue}>{formatShortDate(when)}</Text>
          <Ionicons name="chevron-back" size={18} color={Colors.textSecondary} />
        </Pressable>
        <View style={styles.divider} />
        <Pressable
          onPress={pickDate}
          accessibilityRole="button"
          style={({ pressed }) => [styles.pickerRow, pressed ? styles.pressed : null]}
        >
          <View style={styles.pickerIcon}>
            <Ionicons name="time-outline" size={20} color={Colors.primaryDark} />
          </View>
          <Text style={styles.pickerLabel}>{Strings.appointmentTimeLabel}</Text>
          <Text style={styles.pickerValue}>{formatTime12h(toHHMM(when))}</Text>
          <Ionicons name="chevron-back" size={18} color={Colors.textSecondary} />
        </Pressable>
      </View>

      <Text style={styles.section}>{'تفاصيل الزيارة'}</Text>
      <AppTextField
        label={Strings.doctorNameLabel}
        value={doctorName}
        onChangeText={(v) => setDoctorName(v)}
        error={errors.doctorName}
        placeholder={Strings.doctorNameHint}
      />
      <AppTextField
        label={Strings.specialtyLabel}
        value={specialty}
        onChangeText={(v) => setSpecialty(v)}
        placeholder={Strings.specialtyHint}
      />
      <AppTextField
        label={Strings.locationLabel}
        value={location}
        onChangeText={(v) => setLocation(v)}
        placeholder={Strings.locationHint}
      />
      <AppTextField
        label={Strings.appointmentNotesLabel}
        value={notes}
        onChangeText={(v) => setNotes(v)}
        multiline={true}
      />

      <AppButton title={Strings.save} icon="checkmark" onPress={save} loading={busy} />
    </PageWrapper>
  );
}

const styles = StyleSheet.create({
  section: {
    ...TextStyles.heading,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  whenCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusLg,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  pickerRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    height: Spacing.touchMin + 8,
    paddingHorizontal: Spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
  pickerIcon: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    flex: 1,
    minWidth: 0,
  },
  pickerValue: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
    flexShrink: 1,
    minWidth: 0,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSoft,
    marginHorizontal: Spacing.sm,
  },
});
