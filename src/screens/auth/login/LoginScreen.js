// ═══════════════════════════════════════════════════════════
// شاشة تسجيل الدخول — «مفكرة الدوا»
//
// منقولة من lib/screens/auth/login_screen.dart في فلاتر.
// التصميم: رأس أخضر بترولي فيه اللوجو والشعار، وفوقه كارت
// أبيض فيه الفورم. مبسطة للموبايل: تصميم العمودين العريض
// اللي في فلاتر للتابلت اتشال عشان الكود يفضل بسيط.
// ═══════════════════════════════════════════════════════════

import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CapsuleLogo from '../../../shared/CapsuleLogo';
import LoginForm from './components/LoginForm';
import { Strings } from '../../../lib/strings';
import { Colors, Spacing, Fonts } from '../../../lib/theme';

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
            <CapsuleLogo size={72} />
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
  },
  appName: {
    fontSize: 46,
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
    marginTop: Spacing.lg,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Spacing.radiusLg,
    borderTopRightRadius: Spacing.radiusLg,
    marginTop: -Spacing.xxl,
    padding: Spacing.xl,
    flexGrow: 1,
  },
});
