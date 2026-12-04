// ═══════════════════════════════════════════════════════════
// شاشة البداية — خلفية خضرا بترولي + اللوجو والاسم والانتظار
// منقولة من lib/screens/splash_screen.dart في فلاتر.
// ═══════════════════════════════════════════════════════════

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import CapsuleLogo from '../../shared/CapsuleLogo';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, Fonts } from '../../lib/theme';

export default function SplashScreen() {
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <CapsuleLogo size={96} />
      <Text style={styles.name}>{Strings.appName}</Text>
      <Text style={styles.tagline}>{Strings.appTagline}</Text>
      <ActivityIndicator color="#FFFFFF" size="large" style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  name: {
    fontSize: 32,
    fontFamily: Fonts.extraBold,
    color: '#FFFFFF',
    marginTop: Spacing.md,
  },
  tagline: {
    fontSize: 15,
    fontFamily: Fonts.semiBold,
    color: Colors.primaryLight,
    textAlign: 'center',
  },
  spinner: {
    marginTop: Spacing.xxl,
  },
});
