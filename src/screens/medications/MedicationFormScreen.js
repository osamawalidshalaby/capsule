// ── خريطة الصفحة ──
// المسار: /medication-form?id=...
// يقرأ/يكتب: medicationService, settingsService, reminders
// الجداول: medications, medication_schedules, user_settings
// المكوّنات: DrugAutocomplete, AppTextField, AppButton

// ═══════════════════════════════════════════════════════════
// فورم إضافة / تعديل دواء
//
// منقول من lib/screens/medication_form_screen.dart في فلاتر.
// نفس الفورم بيشتغل للحالتين: لو جاله id في الـ params يبقى
// وضع تعديل وبيحمل بيانات الدواء الأول.
//
// المميزة هنا: الإكمال التلقائي — والمستخدم بيكتب أول حروف
// اسم الدوا فتظهر اقتراحات من قايمة الأدوية المصرية، واختيار
// اقتراح بيتعبّى الجرعة الشائعة تلقائياً.
// ═══════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import * as medicationService from '../../services/medicationService';
import * as settingsService from '../../services/settingsService';
import { scheduleMedicationReminders } from '../../reminders';
import { formatTime12h } from '../../lib/dateTime';
import { required } from '../../lib/validators';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, TextStyles, Fonts } from '../../lib/theme';
import { showMessage } from '../../shared/showMessage';
import { PageWrapper } from '../../shared/PageWrapper';
import AppTextField from '../../shared/AppTextField';
import AppButton from '../../shared/AppButton';
import DrugAutocomplete from './components/DrugAutocomplete';

export default function MedicationFormScreen() {
  const { id } = useLocalSearchParams();
  const { userId, fullName, conditions } = useAuth();
  const isEdit = Boolean(id);

  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [notes, setNotes] = useState('');
  const [times, setTimes] = useState([]); // قايمة "08:30"
  const [nameError, setNameError] = useState(null);
  const [busy, setBusy] = useState(false);

  // وضع التعديل: بنحمل الدواء ومواعيده من القاعدة
  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const [meds, scheds] = await Promise.all([
          medicationService.fetchMedications(),
          medicationService.fetchSchedules(),
        ]);
        const med = meds.find((m) => m.id === id);
        if (med) {
          setName(med.name);
          setDosage(med.dosage);
          setNotes(med.notes);
        }
        setTimes(
          scheds
            .filter((s) => s.medication_id === id && s.is_enabled)
            .map((s) => s.reminder_time)
        );
      } catch (error) {
        showMessage(Strings.errorGeneric);
      }
    })();
  }, [isEdit, id]);

  // اختيار وقت الجرعة — منتقي النظام الجاهز
  function addTime() {
    DateTimePickerAndroid.open({
      value: new Date(),
      mode: 'time',
      is24Hour: false,
      onChange: (_event, picked) => {
        if (!picked) return;
        const hh = String(picked.getHours()).padStart(2, '0');
        const mm = String(picked.getMinutes()).padStart(2, '0');
        const time = `${hh}:${mm}`;
        // من غير تكرار — نفس الوقت مرتين مش لازمة
        setTimes((current) =>
          current.includes(time) ? current : [...current, time].sort()
        );
      },
    });
  }

  async function save() {
    if (busy) return;
    const nameError = required(name, 'اكتب اسم الدواء');
    setNameError(nameError);
    if (nameError) return;

    setBusy(true);
    try {
      const medication = { name: name.trim(), dosage: dosage.trim(), notes: notes.trim(), is_active: true };

      if (isEdit) {
        const existing = await medicationService.fetchMedications();
        const med = existing.find((m) => m.id === id);
        await medicationService.updateMedication({ ...med, ...medication }, times);
      } else {
        await medicationService.addMedication(userId, medication, times);
      }

      // إعادة جدولة تذكيرات الأدوية بعد التغيير
      const [meds, scheds] = await Promise.all([
        medicationService.fetchMedications(),
        medicationService.fetchSchedules(),
      ]);
      const settings = await settingsService.fetchSettings(userId);
      await scheduleMedicationReminders(
        userId,
        fullName,
        meds,
        scheds,
        settings.medication_notifications_enabled
      );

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
      <Text style={TextStyles.screenTitle}>
        {isEdit ? Strings.editMedication : Strings.addMedication}
      </Text>

      <Text style={styles.section}>{'بيانات الدوا'}</Text>

      {/* الإكمال التلقائي بأسماء الأدوية المصرية */}
      <DrugAutocomplete
        label={Strings.medicationNameLabel}
        value={name}
        onChangeText={(v) => {
          setName(v);
          setNameError(null);
        }}
        error={nameError}
        conditions={conditions}
        onPick={(drug) => {
          setName(drug.name);
          if (dosage.trim().length === 0) {
            setDosage(drug.commonDose);
          }
        }}
      />

      <AppTextField
        label={Strings.dosageLabel}
        value={dosage}
        onChangeText={(v) => setDosage(v)}
        placeholder={Strings.dosageHint}
      />
      <AppTextField
        label={Strings.notesLabel}
        value={notes}
        onChangeText={(v) => setNotes(v)}
        placeholder={Strings.notesHint}
        multiline={true}
      />

      {/* ── مواعيد الجرعات ── */}
      <View style={styles.timesBox}>
        <Text style={TextStyles.heading}>{Strings.doseTimes}</Text>
        <View style={styles.chipsRow}>
          {times.length === 0 ? (
            <Text style={TextStyles.body}>مفيش وقت مسجل</Text>
          ) : (
            times.map((time) => (
              <View key={time} style={styles.timeChip}>
                <Text style={styles.timeText}>{formatTime12h(time)}</Text>
                <Pressable
                  onPress={() => setTimes(times.filter((t) => t !== time))}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={16} color={Colors.primaryDark} />
                </Pressable>
              </View>
            ))
          )}
        </View>
        <Pressable onPress={addTime} style={styles.addTimeButton}>
          <Ionicons name="time-outline" size={20} color={Colors.primaryDark} />
          <Text style={styles.addTimeText}>{Strings.addTime}</Text>
        </Pressable>
      </View>

      <AppButton title={Strings.save} onPress={save} loading={busy} />
    </PageWrapper>
  );
}

const styles = StyleSheet.create({
  section: {
    ...TextStyles.heading,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  timesBox: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  chipsRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  timeChip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusSm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  timeText: {
    ...TextStyles.body,
    color: Colors.primaryDark,
    fontFamily: Fonts.bold,
    flexShrink: 1,
    minWidth: 0,
  },
  addTimeButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    height: Spacing.touchMin,
  },
  addTimeText: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
});
