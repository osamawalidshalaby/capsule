// ── خريطة الصفحة ──
// المسار: /measurement-form
// يقرأ/يكتب: vitalService
// الجداول: vital_measurements
// المكوّنات: AppTextField, AppButton, VitalResultCard, Modal النتيجة

// ═══════════════════════════════════════════════════════════
// فورم قياس جديد — ضغط / سكر / نبض
//
// منقول من lib/screens/health/measurement_form_screen.dart في فلاتر.
// الأقسام بتظهر حسب أمراض المستخدم المسجلة. بعد الحفظ بنقيّم
// القراءة ونعرض نتيجتها في نافذة (طبيعي / عالية / طوارئ...).
// ═══════════════════════════════════════════════════════════

import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import * as vitalService from '../../services/vitalService';
import { evaluateVital } from '../../lib/vitalsEvaluator';
import { formatTime12h, toHHMM } from '../../lib/dateTime';
import { numberInRange } from '../../lib/validators';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, TextStyles, Fonts } from '../../lib/theme';
import { showMessage } from '../../shared/showMessage';
import { PageWrapper } from '../../shared/PageWrapper';
import AppTextField from '../../shared/AppTextField';
import AppButton from '../../shared/AppButton';
import { VitalResultCard } from '../../shared/VitalStatusBadge';

export default function MeasurementFormScreen() {
  const router = useRouter();
  const { userId, conditions } = useAuth();

  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [sugarValue, setSugarValue] = useState('');
  const [sugarContext, setSugarContext] = useState('random');
  const [pulseValue, setPulseValue] = useState('');
  const [measuredAt, setMeasuredAt] = useState(new Date());
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // نتيجة التقييم بعد الحفظ

  function pickTime() {
    DateTimePickerAndroid.open({
      value: measuredAt,
      mode: 'time',
      is24Hour: false,
      onChange: (_event, picked) => {
        if (picked) setMeasuredAt(picked);
      },
    });
  }

  async function save() {
    if (busy) return;
    const found = {};

    // التحقق من القيم المدخلة — حسب الأقسام اللي ظاهرة
    if (conditions.includes('bp')) {
      const sys = numberInRange(systolic, 60, 300, 'اكتب الرقم الكبير');
      if (sys) found.systolic = sys;
      const dia = numberInRange(diastolic, 30, 200, 'اكتب الرقم الصغير');
      if (dia) found.diastolic = dia;
    }
    if (conditions.includes('sugar')) {
      const sugar = numberInRange(sugarValue, 30, 600, 'اكتب قراءة السكر');
      if (sugar) found.sugarValue = sugar;
    }
    if (conditions.includes('heart')) {
      const pulse = numberInRange(pulseValue, 30, 220, 'اكتب النبض');
      if (pulse) found.pulseValue = pulse;
    }
    if (Object.keys(found).length === 0 && conditions.length === 0) {
      found.systolic = 'سجل أمراضك المزمنة من الإعدادات الأول';
    }

    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      // بنبني القراءة حسب نوعها — الأعمدة اللي مش محتاجينها null
      let measurement;
      if (conditions.includes('bp') && (systolic || diastolic)) {
        measurement = {
          type: 'bp',
          systolic: parseInt(systolic, 10),
          diastolic: parseInt(diastolic, 10),
          value: null,
          context: null,
        };
      } else if (conditions.includes('sugar') && sugarValue) {
        measurement = {
          type: 'sugar',
          systolic: null,
          diastolic: null,
          value: parseInt(sugarValue, 10),
          context: sugarContext,
        };
      } else {
        measurement = {
          type: 'pulse',
          systolic: null,
          diastolic: null,
          value: parseInt(pulseValue, 10),
          context: null,
        };
      }
      measurement.note = note.trim();
      measurement.measuredAt = measuredAt;

      const saved = await vitalService.addMeasurement(userId, measurement);
      showMessage(Strings.successMeasurementSaved);

      // نقيّم القراءة ونعرض النتيجة في نافذة فوق الشاشة
      setResult(evaluateVital(saved));
    } catch (error) {
      showMessage(Strings.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageWrapper>
      <Text style={TextStyles.screenTitle}>{Strings.measurementTitle}</Text>
      <Text style={[TextStyles.bodySecondary, { marginTop: Spacing.sm }]}>
        {Strings.measurementIntro}
      </Text>

      {/* ── الضغط ── */}
      {conditions.includes('bp') ? (
        <>
          <Text style={styles.section}>{'ضغط الدم'}</Text>
          <View style={styles.row}>
            <AppTextField
              label={Strings.bpSystolicLabel}
              value={systolic}
              onChangeText={(v) => setSystolic(v)}
              error={errors.systolic}
              keyboardType="number-pad"
              style={{ flex: 1 }}
            />
            <View style={{ width: Spacing.lg }} />
            <AppTextField
              label={Strings.bpDiastolicLabel}
              value={diastolic}
              onChangeText={(v) => setDiastolic(v)}
              error={errors.diastolic}
              keyboardType="number-pad"
              style={{ flex: 1 }}
            />
          </View>
        </>
      ) : null}

      {/* ── السكر ── */}
      {conditions.includes('sugar') ? (
        <>
          <Text style={styles.section}>{'السكري'}</Text>
          <AppTextField
            label={Strings.sugarValueLabel}
            value={sugarValue}
            onChangeText={(v) => setSugarValue(v)}
            error={errors.sugarValue}
            keyboardType="number-pad"
          />
          <Text style={styles.choiceLabel}>{Strings.sugarContextHint}</Text>
          <View style={styles.choicesRow}>
            <ChoiceButton
              label={Strings.sugarRandom}
              selected={sugarContext === 'random'}
              onPress={() => setSugarContext('random')}
            />
            <ChoiceButton
              label={Strings.sugarFasting}
              selected={sugarContext === 'fasting'}
              onPress={() => setSugarContext('fasting')}
            />
          </View>
        </>
      ) : null}

      {/* ── النبض ── */}
      {conditions.includes('heart') ? (
        <>
          <Text style={styles.section}>{Strings.vitalTypePulse}</Text>
          <AppTextField
            label={Strings.pulseValueLabel}
            value={pulseValue}
            onChangeText={(v) => setPulseValue(v)}
            error={errors.pulseValue}
            keyboardType="number-pad"
          />
        </>
      ) : null}

      {/* ── وقت القياس + ملاحظة ── */}
      <Pressable onPress={pickTime} style={styles.timeRow}>
        <Ionicons name="time-outline" size={20} color={Colors.primaryDark} />
        <Text style={styles.timeLabel}>{Strings.measurementTimeLabel}: </Text>
        <Text style={styles.timeValue}>{formatTime12h(toHHMM(measuredAt))}</Text>
      </Pressable>
      <AppTextField
        label={Strings.measurementNoteLabel}
        value={note}
        onChangeText={(v) => setNote(v)}
        placeholder={Strings.measurementNoteHint}
        multiline={true}
      />

      <AppButton title={Strings.saveMeasurement} onPress={save} loading={busy} />

      {/* ── نافذة نتيجة التقييم ── */}
      <Modal visible={result !== null} transparent={true} animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            {result ? <VitalResultCard status={result} /> : null}
            <AppButton
              title={Strings.ok}
              onPress={() => {
                setResult(null);
                router.back();
              }}
              style={{ marginTop: Spacing.lg }}
            />
          </View>
        </View>
      </Modal>
    </PageWrapper>
  );
}

// زرار الاختيار (صايم / عشوائي) — بديل SegmentedButton من فلاتر
function ChoiceButton({ label, selected, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.choice, selected ? styles.choiceSelected : null]}>
      <Text style={[styles.choiceText, selected ? styles.choiceTextSelected : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    ...TextStyles.heading,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: 'row-reverse',
  },
  choiceLabel: {
    ...TextStyles.small,
    marginBottom: Spacing.sm,
  },
  choicesRow: {
    flexDirection: 'row-reverse',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  choice: {
    flex: 1,
    height: 48,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceSelected: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  choiceText: {
    fontSize: 15,
    fontFamily: Fonts.semiBold,
    color: Colors.textSecondary,
  },
  choiceTextSelected: {
    color: Colors.primaryDark,
    fontFamily: Fonts.bold,
  },
  timeRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.neutralLight,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.lg,
    height: Spacing.touchMin,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  timeLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
  },
  timeValue: {
    ...TextStyles.body,
    color: Colors.primaryDark,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalBox: {
    width: '100%',
  },
});
