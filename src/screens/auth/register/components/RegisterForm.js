// ═══════════════════════════════════════════════════════════
// فورم إنشاء الحساب — الاسم والبريد وكلمة المرور + الأمراض المزمنة
//
// الأمراض المزمنة اختيارية: بتتحط في user metadata مع الحساب،
// و Trigger القاعدة بيسجلها في profiles تلقائياً.
// ═══════════════════════════════════════════════════════════

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import AppButton from '../../../../shared/AppButton';
import AppTextField from '../../../../shared/AppTextField';
import ConditionChips from '../../../settings/components/ConditionChips';
import { showMessage } from '../../../../shared/showMessage';
import * as authService from '../../../../services/authService';
import { friendlyError } from '../../../../lib/dateTime';
import { CONDITIONS } from '../../../../lib/conditions';
import { required, email as emailValidator, password as passwordValidator } from '../../../../lib/validators';
import { Strings } from '../../../../lib/strings';
import { Colors, Spacing, TextStyles } from '../../../../lib/theme';

export default function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [conditions, setConditions] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  function toggleCondition(key) {
    if (conditions.includes(key)) {
      setConditions(conditions.filter((c) => c !== key));
    } else {
      setConditions([...conditions, key]);
    }
  }

  function validate() {
    const found = {};
    const nameError = required(fullName, 'اكتب اسمك');
    if (nameError) found.fullName = nameError;
    const emailError = emailValidator(email);
    if (emailError) found.email = emailError;
    const passwordError = passwordValidator(password);
    if (passwordError) found.password = passwordError;
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  async function submit() {
    if (busy) return;
    if (!validate()) return;
    setBusy(true);
    try {
      const result = await authService.signUp(email.trim(), password, fullName.trim(), conditions);
      if (result === 'confirmationRequired') {
        // Supabase طلب تأكيد البريد الأول — بنقول للمستخدم ويغير الصفحة
        showMessage(Strings.confirmSignupEmail);
        router.back();
      }
      // لو signedIn: الـ AuthGate بيحوّله للتبويبات تلقائياً
    } catch (error) {
      showMessage(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Text style={TextStyles.screenTitle}>{Strings.registerTitle}</Text>
      <Text style={[TextStyles.bodySecondary, styles.subtitle]}>
        {Strings.registerSubtitle}
      </Text>

      <AppTextField
        label={Strings.fullNameLabel}
        value={fullName}
        onChangeText={(v) => setFullName(v)}
        error={errors.fullName}
      />

      {/* ── الأمراض المزمنة (اختياري) ── */}
      <Text style={styles.sectionTitle}>بيانات الدخول</Text>
      <AppTextField
        label={Strings.emailLabel}
        value={email}
        onChangeText={(v) => setEmail(v)}
        error={errors.email}
        ltr={true}
        keyboardType="email-address"
      />
      <AppTextField
        label={Strings.passwordLabel}
        value={password}
        onChangeText={(v) => setPassword(v)}
        error={errors.password}
        secureTextEntry={true}
      />

      <Text style={styles.sectionTitle}>{Strings.conditionsSignupTitle}</Text>
      <Text style={[TextStyles.small, styles.conditionsHint]}>
        {Strings.conditionsSignupHint}
      </Text>
      <View style={styles.chipsRow}>
        <ConditionChips
          conditions={CONDITIONS}
          selected={conditions}
          onToggle={toggleCondition}
        />
      </View>

      <AppButton title={Strings.registerButton} onPress={submit} loading={busy} />

      <Pressable onPress={() => router.back()} style={styles.linkRow}>
        <Text style={TextStyles.bodySecondary}>{Strings.haveAccount} </Text>
        <Text style={styles.link}>{Strings.backToLogin}</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    ...TextStyles.heading,
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  conditionsHint: {
    marginBottom: Spacing.md,
  },
  chipsRow: {
    marginBottom: Spacing.xl,
  },
  linkRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    marginTop: Spacing.lg,
    marginBottom: Spacing.xxl,
    height: Spacing.touchMin,
    alignItems: 'center',
  },
  link: {
    ...TextStyles.body,
    color: Colors.primary,
    fontFamily: 'Cairo-SemiBold',
  },
});
