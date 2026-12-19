// ═══════════════════════════════════════════════════════════
// شاشة إنشاء الحساب
//
// منقولة من lib/screens/auth/register_screen.dart في فلاتر.
// فيها كمان اختيار الأمراض المزمنة — البيانات دي بتتبعت مع
// حساب Supabase الجديد والـ Trigger في القاعدة بيسجلها
// تلقائياً في جدول profiles (migration 0004).
// ═══════════════════════════════════════════════════════════

import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CapsuleLogo, AppButton, AppTextField, ConditionChips, showMessage } from '../../shared/ui';
import { Strings } from '../../lib/strings';
import { Colors, Shadows, Spacing, Fonts, TextStyles } from '../../lib/theme';
import { useState } from 'react';
import { authService } from '../../services/api';
import { friendlyError, required, email as emailValidator, password as passwordValidator } from '../../lib/utils';
import { CONDITIONS } from '../../lib/health';

export default function RegisterScreen() {
  const router = useRouter();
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
          {/* ── الشريط الأخضر اللي فوق: زرار رجوع + اللوجو ── */}
          <View style={[styles.header, { paddingTop: insets.top + Spacing.xl }]}>
            <View style={styles.headerCircle} />
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="رجوع"
              hitSlop={8}
              style={({ pressed }) => [
                styles.backButton,
                { top: insets.top + Spacing.lg },
                pressed ? styles.pressed : null,
              ]}
            >
              <Ionicons name="arrow-forward" size={22} color="#FFFFFF" />
            </Pressable>
            <View style={styles.logoRing}>
              <CapsuleLogo size={52} />
            </View>
            <Text style={styles.headerName}>{Strings.appName}</Text>
            <Text style={styles.headerCaption}>مفكّرة الدوا اليومية</Text>
          </View>

          {/* ── كارت الفورم ── */}
          <View style={styles.formCard}>
            <RegisterForm />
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
  header: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    overflow: 'hidden',
  },
  headerCircle: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: -80,
    left: -50,
  },
  logoRing: {
    padding: 5,
    borderRadius: Spacing.radiusFull,
    backgroundColor: 'rgba(255,255,255,0.16)',
    ...Shadows.raised,
  },
  backButton: {
    position: 'absolute',
    right: Spacing.lg,
    width: 42,
    height: 42,
    borderRadius: Spacing.radiusFull,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
  headerName: {
    fontSize: 26,
    fontFamily: Fonts.extraBold,
    color: '#FFFFFF',
    marginTop: Spacing.md,
  },
  headerCaption: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
    color: Colors.primaryLight,
    marginTop: Spacing.xs,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -Spacing.lg,
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    flexGrow: 1,
  },
});

// ── فورم إنشاء الحساب ──
function RegisterForm() {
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
      <Text style={[TextStyles.bodySecondary, formStyles.subtitle]}>
        {Strings.registerSubtitle}
      </Text>

      <AppTextField
        label={Strings.fullNameLabel}
        value={fullName}
        onChangeText={(v) => setFullName(v)}
        error={errors.fullName}
      />

      {/* ── الأمراض المزمنة (اختياري) ── */}
      <Text style={formStyles.sectionTitle}>بيانات الدخول</Text>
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

      <Text style={formStyles.sectionTitle}>{Strings.conditionsSignupTitle}</Text>
      <Text style={[TextStyles.small, formStyles.conditionsHint]}>
        {Strings.conditionsSignupHint}
      </Text>
      <View style={formStyles.conditionsCard}>
        <ConditionChips
          conditions={CONDITIONS}
          selected={conditions}
          onToggle={toggleCondition}
        />
      </View>

      <AppButton title={Strings.registerButton} icon="person-add-outline" onPress={submit} loading={busy} />

      <Pressable onPress={() => router.back()} style={formStyles.linkRow}>
        <Text style={TextStyles.bodySecondary}>{Strings.haveAccount} </Text>
        <Text style={formStyles.link}>{Strings.backToLogin}</Text>
      </Pressable>
    </>
  );
}

const formStyles = StyleSheet.create({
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
    lineHeight: 20,
  },
  conditionsCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.md,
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
