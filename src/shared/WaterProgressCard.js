// ═══════════════════════════════════════════════════════════
// كارت تقدم المياه — إجمالي النهاردة من الهدف
//
// مبسط من lib/widgets/water_progress_card.dart في فلاتر:
// هناك كان فيه مسطرة مدرجة مرسومة بـ CustomPaint — هنا
// شريط تقدم بسيط بنفس الألوان.
// ═══════════════════════════════════════════════════════════

import { StyleSheet, Text, View } from 'react-native';
import { Colors, Spacing, TextStyles, Fonts } from '../lib/theme';
import { formatArabicNumber } from '../lib/dateTime';

export default function WaterProgressCard({ todayMl, goalMl }) {
  // النسبة من الهدف — وبنقفلها على 100% لو عدّاها
  const ratio = goalMl > 0 ? Math.min(todayMl / goalMl, 1) : 0;

  return (
    <View style={styles.card}>
      <Text style={TextStyles.bodySecondary}>إجمالي النهاردة</Text>
      <Text style={styles.amount}>
        {formatArabicNumber(todayMl)}
        <Text style={styles.unit}> مل</Text>
      </Text>
      <Text style={TextStyles.bodySecondary}>
        {formatArabicNumber(Math.round((todayMl / goalMl) * 100))}٪ من الهدف اليومي
      </Text>

      {/* شريط التقدم */}
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(ratio * 100)}%` }]} />
      </View>
      <Text style={styles.goal}>
        الهدف: {formatArabicNumber(goalMl)} مل
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.waterLight,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
  },
  amount: {
    fontSize: 38,
    fontFamily: Fonts.extraBold,
    color: Colors.water,
    marginTop: Spacing.xs,
  },
  track: {
    height: 12,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    marginTop: Spacing.lg,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.water,
  },
  goal: {
    ...TextStyles.small,
    marginTop: Spacing.sm,
    color: Colors.water,
  },
  unit: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
});
