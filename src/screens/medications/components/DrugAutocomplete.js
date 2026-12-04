// ═══════════════════════════════════════════════════════════
// الإكمال التلقائي لاسم الدواء
//
// المستخدم بيكتب، واحنا بنفلتر قايمة الأدوية المصرية
// (searchDrugs في lib/egyptianMedications.js) ونعرض 8 اقتراحات
// بس — لما يختار واحد بيرجع للفورم عشان يتعبّى الجرعة الشائعة.
//
// ملاحظة مهمة: الاختيار بـ onPress (مش onPressIn) عشان لو
// المستخدم بيسحب القايمة مايتختارش دوا بالغلط. وعشان كده
// إخفاء القايمة عند الـ blur متأخر شوية: بعض أجهزة أندرويد
// بتعمل blur لحقل الكتابة أول ما الصباع تلمس اقتراح، فلو أخفينا
// القايمة فورًا كان الضغط بيضيع قبل ما onPress يتنفذ.
// ═══════════════════════════════════════════════════════════

import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { searchDrugs } from '../../../lib/egyptianMedications';
import { Strings } from '../../../lib/strings';
import { Colors, Spacing, TextStyles, Fonts } from '../../../lib/theme';

// مهلة إخفاء القايمة بعد الـ blur — كافية إن الضغطة العادية تخلص
const BLUR_HIDE_DELAY = 500;

export default function DrugAutocomplete({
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
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error ? styles.inputError : null]}
        value={value}
        onChangeText={onChangeText}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={Strings.medicationNameHint}
        placeholderTextColor={Colors.textSecondary}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {suggestions.length > 0 ? (
        <View style={styles.suggestions}>
          {suggestions.map((drug) => (
            <Pressable
              key={drug.name}
              onPress={() => pick(drug)}
              style={styles.suggestion}
            >
              <View style={styles.suggestionText}>
                <Text style={styles.suggestionName}>{drug.name}</Text>
                <Text style={styles.suggestionGeneric}>{drug.genericName}</Text>
              </View>
              <Text style={styles.suggestionDose}>{drug.commonDose}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...TextStyles.body,
    marginBottom: Spacing.sm,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
    height: 52,
    fontSize: 16,
    fontFamily: Fonts.regular,
    color: Colors.textPrimary,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  error: {
    ...TextStyles.small,
    color: Colors.danger,
    marginTop: Spacing.sm,
  },
  suggestions: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusMd,
    marginTop: Spacing.sm,
    overflow: 'hidden',
  },
  suggestion: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: Spacing.touchMin,
  },
  suggestionText: {
    flexShrink: 1,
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
    maxWidth: 130,
    flexShrink: 0,
    textAlign: 'left',
  },
});
