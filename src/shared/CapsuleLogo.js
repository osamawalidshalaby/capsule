// ═══════════════════════════════════════════════════════════
// لوجو كبسولة — دايرة كريمي جواها كبسولة خضرا مايلة
//
// مبسط من lib/widgets/capsule_logo.dart في فلاتر (الرسم بالـ
// CustomPaint): هنا معمول بـ View بسيطة — نصف كبسولة أخضر
// ونصف فاتح، مايلة 45 درجة.
// ═══════════════════════════════════════════════════════════

import { StyleSheet, View } from 'react-native';
import { Colors } from '../lib/theme';

export default function CapsuleLogo({ size = 48, style }) {
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size },
        style,
      ]}
    >
      {/* الكبسولة نفسها — مستطيل بحواف دائرية مايل، نصين بلونين */}
      <View style={[styles.capsule, { width: size * 0.55, height: size * 0.26 }]}>
        <View style={[styles.half, { backgroundColor: Colors.primary, borderTopRightRadius: 99, borderBottomRightRadius: 99 }]} />
        <View style={[styles.half, { backgroundColor: Colors.primaryLight }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    borderRadius: 999,
    backgroundColor: '#F7F0E2', // نفس لون خلفية اللوجو في فلاتر
    alignItems: 'center',
    justifyContent: 'center',
  },
  capsule: {
    flexDirection: 'row',
    borderRadius: 99,
    overflow: 'hidden',
    transform: [{ rotate: '-45deg' }],
  },
  half: {
    flex: 1,
  },
});
