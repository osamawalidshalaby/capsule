// ═══════════════════════════════════════════════════════════
// شاشة البداية (Splash) — أول صفحة في التطبيق
//
// شاشة ثابتة بس: لوجو + اسم التطبيق + مؤشر انتظار.
// الـ AuthGate في _layout.js هو اللي بيقرر يودي المستخدم فين
// بعد ما يعرف حالته، والـ useEffect هنا بيسرّع التحويل.
// ═══════════════════════════════════════════════════════════

import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import SplashScreen from '../screens/splash/SplashScreen';

export default function Page() {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'authenticated') {
      router.replace('/home');
    } else {
      router.replace('/(auth)/login');
    }
  }, [status, router]);

  return <SplashScreen />;
}
