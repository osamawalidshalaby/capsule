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

import { useEffect, useState, useRef } from 'react';
import { Pressable, StyleSheet, Text, View, TextInput } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { medicationService, settingsService } from '../services/api';
import { scheduleMedicationReminders } from '../reminders';
import { formatTime12h, required } from '../lib/utils';
import { Strings } from '../lib/strings';
import { Colors, Spacing, TextStyles, Fonts, Shadows } from '../lib/theme';
import { showMessage, PageWrapper, ScreenHeader, AppTextField, AppButton } from '../shared/ui';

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
      <ScreenHeader
        title={isEdit ? Strings.editMedication : Strings.addMedication}
        subtitle="بيانات الدوا ومواعيد التذكير"
      />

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
        <View style={styles.timesTitleRow}>
          <View style={styles.timesIcon}>
            <Ionicons name="alarm-outline" size={20} color={Colors.primaryDark} />
          </View>
          <Text style={TextStyles.heading}>{Strings.doseTimes}</Text>
        </View>
        <View style={styles.chipsRow}>
          {times.length === 0 ? (
            <Text style={styles.emptyTimes}>مفيش وقت مسجل — ضيف أول ميعاد للدواء</Text>
          ) : (
            times.map((time) => (
              <View key={time} style={styles.timeChip}>
                <Text style={styles.timeText}>{formatTime12h(time)}</Text>
                <Pressable
                  onPress={() => setTimes(times.filter((t) => t !== time))}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="حذف الوقت"
                  style={styles.chipClose}
                >
                  <Ionicons name="close" size={14} color={Colors.primaryDark} />
                </Pressable>
              </View>
            ))
          )}
        </View>
        <Pressable
          onPress={addTime}
          accessibilityRole="button"
          style={({ pressed }) => [styles.addTimeButton, pressed ? styles.pressed : null]}
        >
          <Ionicons name="add-circle-outline" size={20} color={Colors.primaryDark} />
          <Text style={styles.addTimeText}>{Strings.addTime}</Text>
        </Pressable>
      </View>

      <AppButton
        title={Strings.save}
        icon="checkmark"
        onPress={save}
        loading={busy}
      />
    </PageWrapper>
  );
}

const styles = StyleSheet.create({
  section: {
    ...TextStyles.heading,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  timesBox: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  timesTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  timesIcon: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  emptyTimes: {
    ...TextStyles.bodySecondary,
    flexShrink: 1,
  },
  timeChip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusFull,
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
  chipClose: {
    width: 22,
    height: 22,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTimeButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    height: Spacing.touchMin,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  pressed: {
    opacity: 0.8,
  },
  addTimeText: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
  },
});

// ── الإكمال التلقائي لاسم الدواء ──
const BLUR_HIDE_DELAY = 500;

function DrugAutocomplete({
  label,
  value,
  onChangeText,
  error,
  conditions,
  onPick,
}) {
  // الاقتراحات بتظهر بس لما الحقل فيه حروف والمستخدم بيكتب
  const [focused, setFocused] = useState(false);
  // بنرفع العلم ده وقت الاختيار عشان نمنع onBlur من إخفاء القايمة
  const pickingRef = useRef(false);
  const hideTimerRef = useRef(null);

  const suggestions = focused && value.trim().length > 0 ? searchDrugs(value, conditions) : [];

  // تنظيف مؤقت الإخفاء لو الشاشة اتقفلت قبل ما يشتغل
  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  function handleFocus() {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setFocused(true);
  }

  function handleBlur() {
    if (pickingRef.current) return;
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      hideTimerRef.current = null;
      if (!pickingRef.current) setFocused(false);
    }, BLUR_HIDE_DELAY);
  }

  function pick(drug) {
    pickingRef.current = true;
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    onPick(drug);
    setFocused(false);
    // بنصفر العلم بعد ما الحدث والـ re-render يخلصوا
    setTimeout(() => {
      pickingRef.current = false;
    }, 0);
  }

  return (
    <View style={autocompleteStyles.container}>
      <Text style={[autocompleteStyles.label, focused ? autocompleteStyles.labelFocused : null]}>{label}</Text>
      <View style={autocompleteStyles.inputWrap}>
        <Ionicons
          name="search-outline"
          size={19}
          color={focused ? Colors.primary : Colors.textSecondary}
          style={autocompleteStyles.searchIcon}
        />
        <TextInput
          style={[
            autocompleteStyles.input,
            focused ? autocompleteStyles.inputFocused : null,
            error ? autocompleteStyles.inputError : null,
          ]}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={Strings.medicationNameHint}
          placeholderTextColor={Colors.placeholder}
        />
      </View>
      {error ? (
        <View style={autocompleteStyles.errorRow}>
          <Ionicons name="alert-circle" size={14} color={Colors.danger} />
          <Text style={autocompleteStyles.error}>{error}</Text>
        </View>
      ) : null}

      {suggestions.length > 0 ? (
        <View style={autocompleteStyles.suggestions}>
          {suggestions.map((drug, index) => (
            <Pressable
              key={drug.name}
              onPress={() => pick(drug)}
              accessibilityRole="button"
              style={({ pressed }) => [
                autocompleteStyles.suggestion,
                index === suggestions.length - 1 ? autocompleteStyles.suggestionLast : null,
                pressed ? autocompleteStyles.suggestionPressed : null,
              ]}
            >
              <View style={autocompleteStyles.suggestionIcon}>
                <Ionicons name="medkit-outline" size={16} color={Colors.primaryDark} />
              </View>
              <View style={autocompleteStyles.suggestionText}>
                <Text style={autocompleteStyles.suggestionName}>{drug.name}</Text>
                <Text style={autocompleteStyles.suggestionGeneric}>{drug.genericName}</Text>
              </View>
              <Text style={autocompleteStyles.suggestionDose}>{drug.commonDose}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const autocompleteStyles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...TextStyles.body,
    fontFamily: Fonts.semiBold,
    marginBottom: Spacing.sm,
  },
  labelFocused: {
    color: Colors.primaryDark,
  },
  inputWrap: {
    justifyContent: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: Spacing.md,
    zIndex: 1,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    borderColor: Colors.borderSoft,
    paddingHorizontal: Spacing.lg,
    paddingLeft: 44,
    height: 54,
    fontSize: 16,
    fontFamily: Fonts.regular,
    color: Colors.textPrimary,
  },
  inputFocused: {
    borderColor: Colors.primary,
    backgroundColor: '#FCFEFD',
  },
  inputError: {
    borderColor: Colors.danger,
  },
  errorRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  error: {
    ...TextStyles.small,
    color: Colors.danger,
    flexShrink: 1,
  },
  suggestions: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusMd,
    marginTop: Spacing.sm,
    overflow: 'hidden',
    ...Shadows.card,
  },
  suggestion: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSoft,
    minHeight: Spacing.touchMin,
  },
  suggestionLast: {
    borderBottomWidth: 0,
  },
  suggestionPressed: {
    backgroundColor: Colors.primaryLight,
  },
  suggestionIcon: {
    width: 30,
    height: 30,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  suggestionText: {
    flex: 1,
    minWidth: 0,
  },
  suggestionName: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
  },
  suggestionGeneric: {
    ...TextStyles.small,
  },
  suggestionDose: {
    ...TextStyles.small,
    color: Colors.primaryDark,
    maxWidth: 110,
    flexShrink: 0,
    textAlign: 'left',
  },
});

// ── قايمة الأدوية المصرية والبحث ──
const egyptianMedications = [
  // ── ضغط الدم ──
  { name: 'كونكور 5mg', genericName: 'بيسوبرولول', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },
  { name: 'كونكور 2.5mg', genericName: 'بيسوبرولول', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },
  { name: 'أملور 5mg', genericName: 'أملوديبين', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'أملور 10mg', genericName: 'أملوديبين', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'تينورمين 50mg', genericName: 'أتينولول', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },
  { name: 'كابوتين 25mg', genericName: 'كابتوبريل', commonDose: 'قرص قبل الأكل مرتين يومياً', conditions: ['bp'] },
  { name: 'زستريل 10mg', genericName: 'ليزينوبريل', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'ديوفان 160mg', genericName: 'فالسارتان', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'مايكارد 40mg', genericName: 'تلميسارتان', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'نيفاتون 10mg', genericName: 'نيفيديبين', commonDose: 'قرص مرتين يومياً', conditions: ['bp'] },
  { name: 'لازيك 40mg', genericName: 'فوروسيميد — مدر للبول', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },
  { name: 'ألداكتون 25mg', genericName: 'سبيرونولاكتون', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },

  // ── السكري ──
  { name: 'جلوكوفاج 500mg', genericName: 'ميتفورمين', commonDose: 'قرص مع الأكل', conditions: ['sugar'] },
  { name: 'جلوكوفاج 850mg', genericName: 'ميتفورمين', commonDose: 'قرص مع الأكل', conditions: ['sugar'] },
  { name: 'جلوكوفاج 1000mg', genericName: 'ميتفورمين', commonDose: 'قرص مع الأكل', conditions: ['sugar'] },
  { name: 'أماريل 1mg', genericName: 'جليميبيريد', commonDose: 'قرص قبل الأكل', conditions: ['sugar'] },
  { name: 'أماريل 2mg', genericName: 'جليميبيريد', commonDose: 'قرص قبل الأكل', conditions: ['sugar'] },
  { name: 'أماريل 3mg', genericName: 'جليميبيريد', commonDose: 'قرص قبل الأكل', conditions: ['sugar'] },
  { name: 'جلوكوفانس 5/500', genericName: 'ميتفورمين + جليميبيريد', commonDose: 'قرص مع الأكل', conditions: ['sugar'] },
  { name: 'داونيل 5mg', genericName: 'جليبينكلاميد', commonDose: 'قرص قبل الأكل', conditions: ['sugar'] },
  { name: 'جانيوفيا 50mg', genericName: 'سيتاجليبتين', commonDose: 'قرص يومياً', conditions: ['sugar'] },
  { name: 'ميكستارد 30/100', genericName: 'إنسولين بشري مختلط', commonDose: 'إبرة قبل الأكل حسب تعليمات الدكتور', conditions: ['sugar'] },
  { name: 'لانتوس سولوستار', genericName: 'إنسولين جلارجين طويل المفعول', commonDose: 'إبرة مرة يومياً بنفس الوقت', conditions: ['sugar'] },
  { name: 'نوفورابيد فليكس بين', genericName: 'إنسولين أسبارت سريع المفعول', commonDose: 'إبرة قبل الأكل مباشرة', conditions: ['sugar'] },
  { name: 'أوزيمبك 1mg', genericName: 'سيماجلوتيد', commonDose: 'إبرة أسبوعياً بنفس اليوم', conditions: ['sugar'] },

  // ── القلب ──
  { name: 'أسبوكيد 75mg', genericName: 'أسبرين — مسيّل للدم', commonDose: 'قرص بعد الأكل', conditions: ['heart'] },
  { name: 'بلافكس 75mg', genericName: 'كلوبيدوجريل', commonDose: 'قرص يومياً', conditions: ['heart'] },
  { name: 'ليبيتور 20mg', genericName: 'أتورڤاستاتين', commonDose: 'قرص بعد العشا', conditions: ['heart'] },
  { name: 'ليبيتور 40mg', genericName: 'أتورڤاستاتين', commonDose: 'قرص بعد العشا', conditions: ['heart'] },
  { name: 'كريستور 10mg', genericName: 'روسوفاستاتين', commonDose: 'قرص يومياً', conditions: ['heart'] },
  { name: 'نيتروماك 2.6mg', genericName: 'تراي نترات جليسرين', commonDose: 'كبسولة صباحاً — وتحت اللسان وقت ألم الصدر', conditions: ['heart'] },
  { name: 'ديجوكسين 0.25mg', genericName: 'ديجوكسين', commonDose: 'قرص صباحاً', conditions: ['heart'] },
  { name: 'كورديارون 200mg', genericName: 'أميودارون', commonDose: 'حسب تعليمات الدكتور', conditions: ['heart'] },
  { name: 'إكساريلتو 20mg', genericName: 'ريفاروكسابان — مضاد تجلط', commonDose: 'قرص مع العشا', conditions: ['heart'] },
  { name: 'وارفارين 5mg', genericName: 'وارفارين — مضاد تجلط', commonDose: 'قرص بعد العشا حسب تحليل السيولة', conditions: ['heart'] },
];

// أقصى عدد اقتراحات بنعرضها في القايمة — عشان تفضل واضحة وكبيرة
const MAX_SUGGESTIONS = 8;

// توحيد الحروف العربية قبل المقارنة عشان البحث يلاقي كل الاشكال:
// أ إ آ ← ا | ة ← ه | ى ← ي | وإزالة التشكيل
function normalizeArabic(text) {
  return text
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/أ/g, 'ا')
    .replace(/إ/g, 'ا')
    .replace(/آ/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
}

// الأدوية المناسبة لأمراض المستخدم — بنقفل البحث عليها
function drugsForConditions(conditions) {
  if (!conditions || conditions.length === 0) return egyptianMedications;
  return egyptianMedications.filter((drug) =>
    drug.conditions.some((c) => conditions.includes(c))
  );
}

// البحث بالاسم التجاري أو المادة الفعالة:
// 1) على الحرف الأول بنطابق البداية — فالمستخدم يكتب «ك» يطلع كونكور
// 2) لو مفيش نتيجة للبداية بنطابق الاحتواء في أي مكان في الاسم
function searchDrugs(rawQuery, conditions) {
  const pool = drugsForConditions(conditions);
  const query = normalizeArabic(rawQuery);
  if (query.length === 0) return pool.slice(0, MAX_SUGGESTIONS);

  const startsWith = pool.filter(
    (drug) =>
      normalizeArabic(drug.name).startsWith(query) ||
      normalizeArabic(drug.genericName).startsWith(query)
  );
  if (startsWith.length > 0) return startsWith.slice(0, MAX_SUGGESTIONS);

  return pool
    .filter(
      (drug) =>
        normalizeArabic(drug.name).includes(query) ||
        normalizeArabic(drug.genericName).includes(query)
    )
    .slice(0, MAX_SUGGESTIONS);
}
