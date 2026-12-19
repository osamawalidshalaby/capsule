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
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { CapsuleLogo } from '../shared/ui';
import { Strings } from '../lib/strings';
import { Colors, Shadows, Spacing, Fonts } from '../lib/theme';


// ── شاشة البداية ──
function SplashScreen() {
  return (
    <View style={splashStyles.screen}>
      <StatusBar style="light" />
      <View style={splashStyles.circleOne} />
      <View style={splashStyles.circleTwo} />
      <View style={splashStyles.logoRing}>
        <CapsuleLogo size={96} />
      </View>
      <Text style={splashStyles.name}>{Strings.appName}</Text>
      <Text style={splashStyles.tagline}>{Strings.appTagline}</Text>
      <ActivityIndicator color="#FFFFFF" size="large" style={splashStyles.spinner} />
    </View>
  );
}

const splashStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
    overflow: 'hidden',
  },
  circleOne: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -140,
    right: -100,
  },
  circleTwo: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.04)',
    bottom: -80,
    left: -60,
  },
  logoRing: {
    padding: 8,
    borderRadius: Spacing.radiusFull,
    backgroundColor: 'rgba(255,255,255,0.16)',
    ...Shadows.raised,
  },
  name: {
    fontSize: 34,
    fontFamily: Fonts.extraBold,
    color: '#FFFFFF',
    marginTop: Spacing.md,
  },
  tagline: {
    fontSize: 15,
    fontFamily: Fonts.semiBold,
    color: Colors.primaryLight,
    textAlign: 'center',
    lineHeight: 23,
  },
  spinner: {
    marginTop: Spacing.xxl,
  },
});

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
