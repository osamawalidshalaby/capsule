// ═══════════════════════════════════════════════════════════
// شاشة تسجيل الدخول — «مفكرة الدوا»
//
// منقولة من lib/screens/auth/login_screen.dart في فلاتر.
// التصميم: رأس أخضر بترولي فيه اللوجو والشعار، وفوقه كارت
// أبيض فيه الفورم. مبسطة للموبايل: تصميم العمودين العريض
// اللي في فلاتر للتابلت اتشال عشان الكود يفضل بسيط.
// ═══════════════════════════════════════════════════════════

import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CapsuleLogo, AppButton, AppTextField, showMessage } from '../../shared/ui';
import { Strings } from '../../lib/strings';
import { Colors, Shadows, Spacing, Fonts, TextStyles } from '../../lib/theme';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { authService } from '../../services/api';
import { friendlyError, required, email as emailValidator } from '../../lib/utils';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior="height" style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── الرأس الأخضر: اللوجو والشعار ── */}
          <View style={[styles.cover, { paddingTop: insets.top + Spacing.xxl }]}>
            <View style={styles.coverCircleOne} />
            <View style={styles.coverCircleTwo} />
            <View style={styles.logoRing}>
              <CapsuleLogo size={72} />
            </View>
            <Text style={styles.appName}>{Strings.appName}</Text>
            <Text style={styles.caption}>مفكّرة الدوا اليومية</Text>
            <Text style={styles.headline}>{'من أول جرعة\nلآخر اليوم.'}</Text>
          </View>

          {/* ── كارت الفورم الأبيض ── */}
          <View style={styles.formCard}>
            <LoginForm />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  cover: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    paddingBottom: Spacing.xxxl + Spacing.lg,
    paddingHorizontal: Spacing.xl,
    overflow: 'hidden',
  },
  coverCircleOne: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: -110,
    right: -70,
  },
  coverCircleTwo: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.05)',
    bottom: -60,
    left: -40,
  },
  logoRing: {
    padding: 6,
    borderRadius: Spacing.radiusFull,
    backgroundColor: 'rgba(255,255,255,0.16)',
    ...Shadows.raised,
  },
  appName: {
    fontSize: 44,
    fontFamily: Fonts.extraBold,
    color: '#FFFFFF',
    marginTop: Spacing.lg,
  },
  caption: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
    color: Colors.primaryLight,
    marginTop: Spacing.xs,
  },
  headline: {
    fontSize: 22,
    fontFamily: Fonts.bold,
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 32,
    marginTop: Spacing.lg,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -Spacing.xxl,
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    flexGrow: 1,
  },
});

// ── فورم تسجيل الدخول ──
function LoginForm() {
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
      <Text style={[TextStyles.bodySecondary, formStyles.subtitle]}>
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

      <AppButton title={Strings.loginButton} icon="log-in-outline" onPress={submit} loading={busy} />

      <Pressable onPress={() => router.push('/(auth)/register')} style={formStyles.linkRow}>
        <Text style={TextStyles.bodySecondary}>{Strings.noAccount} </Text>
        <Text style={formStyles.link}>{Strings.createAccount}</Text>
      </Pressable>
    </>
  );
}

const formStyles = StyleSheet.create({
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
