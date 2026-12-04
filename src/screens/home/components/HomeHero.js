// ═══════════════════════════════════════════════════════════
// كارت الترحيب في أول الشاشة الرئيسية — «الدفتر» الأخضر
//
// فيه: التاريخ بالعربي + زرار الإعدادات + التحية باسم المستخدم
// + عداد الجرعات المسجلة + شريط المياه (بيفتح تبويب المياه).
// ═══════════════════════════════════════════════════════════

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatArabicDate, formatArabicNumber } from '../../../lib/dateTime';
import { Strings } from '../../../lib/strings';
import { Colors, Spacing, Fonts } from '../../../lib/theme';

export default function HomeHero({
  fullName,
  recordedCount,
  totalCount,
  waterMl,
  onOpenWater,
  onOpenSettings,
}) {
  const hour = new Date().getHours();
  const greeting = hour >= 17 ? Strings.goodEvening : Strings.goodMorning;
  // بناخد أول كلمة من الاسم — «محمود أحمد» → «محمود»
  const firstName = fullName.trim().split(/\s+/)[0] || '';

  return (
    <View style={styles.hero}>
      {/* التاريخ + زرار الإعدادات */}
      <View style={styles.topRow}>
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={18} color={Colors.primaryLight} />
          <Text style={styles.date}>{formatArabicDate(new Date())}</Text>
        </View>
        <Pressable onPress={onOpenSettings} hitSlop={12}>
          <Ionicons name="settings-outline" size={22} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* التحية + العداد */}
      <Text style={styles.greeting}>
        {greeting}
        {firstName ? `، ${firstName}` : ''}
      </Text>
      <Text style={styles.counter}>
        سجّلنا النهاردة {formatArabicNumber(recordedCount)} جرعة
        {totalCount > 0 ? ` من ${formatArabicNumber(totalCount)}` : ''}
      </Text>

      {/* شريط المياه — بيفتح تبويب المياه */}
      <Pressable onPress={onOpenWater} style={styles.waterStrip}>
        <Ionicons name="water" size={20} color={Colors.water} />
        <Text style={styles.waterText}>
          {formatArabicNumber(waterMl)} مل مياه النهاردة
        </Text>
        <Ionicons name="chevron-back" size={18} color={Colors.water} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: Colors.primary,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
  },
  topRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  date: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
    color: Colors.primaryLight,
  },
  greeting: {
    fontSize: 24,
    fontFamily: Fonts.extraBold,
    color: '#FFFFFF',
    marginTop: Spacing.lg,
  },
  counter: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
    color: Colors.primaryLight,
    marginTop: Spacing.xs,
  },
  waterStrip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.waterLight,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginTop: Spacing.lg,
  },
  waterText: {
    flex: 1,
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
});
