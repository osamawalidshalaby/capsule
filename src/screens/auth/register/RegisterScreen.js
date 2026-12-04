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
import CapsuleLogo from '../../../shared/CapsuleLogo';
import RegisterForm from './components/RegisterForm';
import { Strings } from '../../../lib/strings';
import { Colors, Spacing, Fonts } from '../../../lib/theme';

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
            <Pressable
              onPress={() => router.back()}
              style={[styles.backButton, { top: insets.top + Spacing.xl }]}
            >
              <Text style={styles.backText}>←</Text>
            </Pressable>
            <CapsuleLogo size={52} />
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
  },
  backButton: {
    position: 'absolute',
    right: Spacing.lg,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 26,
    color: '#FFFFFF',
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
    borderTopLeftRadius: Spacing.radiusLg,
    borderTopRightRadius: Spacing.radiusLg,
    marginTop: -Spacing.lg,
    padding: Spacing.xl,
    flexGrow: 1,
  },
});
