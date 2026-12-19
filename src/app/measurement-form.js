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
import { useAuth } from '../context/AuthContext';
import { vitalService } from '../services/api';
import { evaluateVital } from '../lib/health';
import { formatTime12h, toHHMM, numberInRange } from '../lib/utils';
import { Strings } from '../lib/strings';
import { Colors, Spacing, TextStyles, Fonts } from '../lib/theme';
import { showMessage, PageWrapper, ScreenHeader, AppTextField, AppButton } from '../shared/ui';
import { VitalResultCard } from '../shared/cards';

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
      <ScreenHeader
        title={Strings.measurementTitle}
        subtitle={Strings.measurementIntro}
      />

      {/* مفيش أمراض مسجلة؟ بنوجّه المستخدم للإعدادات بدل ما الفورم يطلع فاضي */}
      {conditions.length === 0 ? (
        <Pressable
          onPress={() => router.push('/settings')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.noticeCard, pressed ? styles.pressed : null]}
        >
          <View style={styles.noticeIcon}>
            <Ionicons name="information-circle-outline" size={22} color={Colors.primaryDark} />
          </View>
          <View style={styles.noticeTextWrap}>
            <Text style={styles.noticeTitle}>محتاج تسجل أمراضك المزمنة الأول</Text>
            <Text style={styles.noticeText}>دوس هنا تروح للإعدادات وتختار الضغط أو السكر أو القلب.</Text>
          </View>
          <Ionicons name="chevron-back" size={18} color={Colors.textSecondary} />
        </Pressable>
      ) : null}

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
              placeholder="مثال: 120"
              style={{ flex: 1 }}
            />
            <AppTextField
              label={Strings.bpDiastolicLabel}
              value={diastolic}
              onChangeText={(v) => setDiastolic(v)}
              error={errors.diastolic}
              keyboardType="number-pad"
              placeholder="مثال: 80"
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
            placeholder="مثال: 110"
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
            placeholder="مثال: 72"
          />
        </>
      ) : null}

      {/* ── وقت القياس + ملاحظة ── */}
      <Pressable
        onPress={pickTime}
        accessibilityRole="button"
        style={({ pressed }) => [styles.timeRow, pressed ? styles.pressed : null]}
      >
        <View style={styles.timeIcon}>
          <Ionicons name="time-outline" size={20} color={Colors.primaryDark} />
        </View>
        <Text style={styles.timeLabel}>{Strings.measurementTimeLabel}</Text>
        <Text style={styles.timeValue}>{formatTime12h(toHHMM(measuredAt))}</Text>
        <Ionicons name="chevron-back" size={18} color={Colors.textSecondary} />
      </Pressable>
      <AppTextField
        label={Strings.measurementNoteLabel}
        value={note}
        onChangeText={(v) => setNote(v)}
        placeholder={Strings.measurementNoteHint}
        multiline={true}
      />

      <AppButton
        title={Strings.saveMeasurement}
        icon="checkmark"
        onPress={save}
        loading={busy}
        disabled={conditions.length === 0}
      />

      {/* ── نافذة نتيجة التقييم ── */}
      <Modal
        visible={result !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setResult(null)}
      >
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
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.choice,
        selected ? styles.choiceSelected : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <Text style={[styles.choiceText, selected ? styles.choiceTextSelected : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  noticeCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  noticeIcon: {
    width: 40,
    height: 40,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  noticeTitle: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
  },
  noticeText: {
    ...TextStyles.small,
    marginTop: 2,
    lineHeight: 19,
  },
  section: {
    ...TextStyles.heading,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: 'row-reverse',
    gap: Spacing.md,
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
    height: 50,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    borderColor: Colors.borderSoft,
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
    paddingHorizontal: Spacing.md,
    minHeight: Spacing.touchMin + 6,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  timeIcon: {
    width: 34,
    height: 34,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    flex: 1,
    minWidth: 0,
  },
  timeValue: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalBox: {
    width: '100%',
  },
});
