// ═══════════════════════════════════════════════════════════
// فورم تسجيل الدخول — حقول البريد وكلمة المرور + الزرار
//
// التحقق بيتعمل هنا قبل النداء على Supabase: لو الحقول ناقصة
// بنظهر رسالة عربية تحت الحقل — بدون أي طلب للشبكة.
// ═══════════════════════════════════════════════════════════

import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import AppButton from '../../../../shared/AppButton';
import AppTextField from '../../../../shared/AppTextField';
import { showMessage } from '../../../../shared/showMessage';
import * as authService from '../../../../services/authService';
import { friendlyError } from '../../../../lib/dateTime';
import { required, email as emailValidator } from '../../../../lib/validators';
import { Strings } from '../../../../lib/strings';
import { Colors, Spacing, TextStyles } from '../../../../lib/theme';

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // التحقق من الحقول — بيرجع كل الأخطاء مرة واحدة
  function validate() {
    const found = {};
    const emailError = emailValidator(email);
    if (emailError) found.email = emailError;
    const passwordError = required(password, 'اكتب كلمة المرور');
    if (passwordError) found.password = passwordError;
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  async function submit() {
    if (busy) return;
    if (!validate()) return;
    setBusy(true);
    try {
      await authService.signIn(email.trim(), password);
      // لو نجح الدخول، الـ AuthGate في _layout.js بيحوّل المستخدم
      // للتبويبات تلقائياً — مفيش navigation هنا
    } catch (error) {
      showMessage(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Text style={TextStyles.screenTitle}>{Strings.loginTitle}</Text>
      <Text style={[TextStyles.bodySecondary, styles.subtitle]}>
        {Strings.loginSubtitle}
      </Text>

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

      <AppButton title={Strings.loginButton} onPress={submit} loading={busy} />

      <Pressable onPress={() => router.push('/(auth)/register')} style={styles.linkRow}>
        <Text style={TextStyles.bodySecondary}>{Strings.noAccount} </Text>
        <Text style={styles.link}>{Strings.createAccount}</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  linkRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    marginTop: Spacing.xl,
    height: Spacing.touchMin,
    alignItems: 'center',
  },
  link: {
    ...TextStyles.body,
    color: Colors.primary,
    fontFamily: 'Cairo-SemiBold',
  },
});
