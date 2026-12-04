// ═══════════════════════════════════════════════════════════
// جذر التطبيق — أول ملف بيتنفذ
//
// بيتحمّل خط Cairo، وبيربط حالة الدخول، وبيرتب الشاشات.
// فتح الشاشات مش مرتبط بإذن الإشعارات.
// ═══════════════════════════════════════════════════════════

import { useEffect } from 'react';
import { Stack, useSegments, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { I18nManager } from 'react-native';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { initNotifications, listenForReminders } from '../reminders';

// ملاحظة: المسارات من src/app: ../ = src و ../../ = جذر المشروع

// تفعيل دعم الاتجاه من اليمين للشمال — بيحتاج إعادة تشغيل التطبيق
// عشان يتطبق على مستوى النظام (عشان النصوص العربية تترتب صح)
I18nManager.allowRTL(true);

// ── خط Cairo — نفس أوزان فلاتر الأربعة ──
const CAIRO_FONTS = {
  Cairo: require('../../assets/fonts/Cairo-Regular.ttf'),
  'Cairo-SemiBold': require('../../assets/fonts/Cairo-SemiBold.ttf'),
  'Cairo-Bold': require('../../assets/fonts/Cairo-Bold.ttf'),
  'Cairo-ExtraBold': require('../../assets/fonts/Cairo-ExtraBold.ttf'),
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts(CAIRO_FONTS);

  // تهيئة الإشعارات المحلية + سماعة النطق الصوتي (مرة واحدة)
  useEffect(() => {
    initNotifications().catch((error) => {
      console.warn('تعذّرت تهيئة الإشعارات المحلية.', error);
    });
    return listenForReminders();
  }, []);

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <AuthGate>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="medication-form" />
          <Stack.Screen name="appointment-form" />
          <Stack.Screen name="measurement-form" />
        </Stack>
      </AuthGate>
    </AuthProvider>
  );
}

// ═══════════════════════════════════════════════════════════
// بوابة المصادقة — بيسمع لحالة الدخول ويقرر وين يودّي المستخدم:
//   مسجل دخول + داخل من صفحات الدخول → التبويبات
//   خارج + يحاول يفتح أي شاشة → صفحة الدخول
// ═══════════════════════════════════════════════════════════
function AuthGate({ children }) {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return;
    const inAuthGroup = segments[0] === '(auth)';

    if (status === 'authenticated' && inAuthGroup) {
      router.replace('/home');
    } else if (status === 'unauthenticated' && !inAuthGroup) {
      router.replace('/(auth)/login');
    }
  }, [status, segments, router]);

  return children;
}
