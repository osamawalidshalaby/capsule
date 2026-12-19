// ── خريطة الصفحة ──
// المسار: /water
// يقرأ/يكتب: waterService, settingsService (+ Realtime)
// الجداول: water_logs, user_settings
// المكوّنات: PageHeading, WaterProgressCard, SectionHeader

// ═══════════════════════════════════════════════════════════
// شاشة المياه — «دفتر المياه»
//
// منقولة من lib/screens/water/water_screen.dart في فلاتر.
// ⚡ أهم ميزة هنا: الـ Realtime — أي كوب جديد يتضاف من أي جهاز
// بيوصل للشاشة المفتوحة فوراً (سماعة في waterService).
// ═══════════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { waterService, settingsService } from '../../services/api';
import { Strings } from '../../lib/strings';
import { Colors, Shadows, Spacing, TextStyles, Fonts } from '../../lib/theme';
import { formatArabicDate, formatArabicNumber, formatDateTimeTime } from '../../lib/utils';
import { showMessage, PageWrapper, PageHeading, SectionHeader } from '../../shared/ui';

export default function WaterScreen() {
  const { userId } = useAuth();
  const [logs, setLogs] = useState([]);
  const [goalMl, setGoalMl] = useState(2000);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!userId) return;
    try {
      const [todayLogs, settings] = await Promise.all([
        waterService.fetchTodayLogs(),
        settingsService.fetchSettings(userId),
      ]);
      setLogs(todayLogs);
      setGoalMl(settings.daily_water_goal_ml);
    } catch (error) {
      showMessage(Strings.errorGeneric);
    }
  }, [userId]);

  // تحميل عند فتح التاب
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // ⚡ سماعة الـ Realtime: أي تغيير في أكواب المستخدم بنعيد التحميل
  useEffect(() => {
    if (!userId) return;
    const unsubscribe = waterService.subscribeToWaterChanges(userId, loadData);
    return unsubscribe;
  }, [userId, loadData]);

  // سحب للأسفل لإعادة التحميل
  async function refresh() {
    setRefreshing(true);
    try {
      await loadData();
    } finally {
      setRefreshing(false);
    }
  }

  async function addWater(amountMl) {
    try {
      await waterService.addLog(userId, amountMl);
      const total = logs.reduce((sum, log) => sum + log.amount_ml, 0) + amountMl;
      if (total >= goalMl) {
        showMessage(Strings.waterGoalReached);
      } else {
        showMessage(Strings.successSaved);
      }
      loadData();
    } catch (error) {
      showMessage(Strings.errorGeneric);
    }
  }

  function confirmDelete(log) {
    Alert.alert(Strings.confirmDelete, Strings.deleteItemQuestion, [
      { text: Strings.cancel, style: 'cancel' },
      {
        text: Strings.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await waterService.deleteLog(log.id);
            showMessage(Strings.successDeleted);
            loadData();
          } catch (error) {
            showMessage(Strings.errorGeneric);
          }
        },
      },
    ]);
  }

  const totalMl = logs.reduce((sum, log) => sum + log.amount_ml, 0);

  return (
    <PageWrapper
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      <PageHeading
        eyebrow={formatArabicDate(new Date())}
        title={'دفتر المياه'}
        description={Strings.waterTracker}
      />

      <WaterProgressCard todayMl={totalMl} goalMl={goalMl} />

      {/* زرار الكوب والزجاجة — نفس أزرار فلاتر */}
      <View style={styles.quickRow}>
        <Pressable
          onPress={() => addWater(250)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.quickButton, pressed ? styles.pressed : null]}
        >
          <View style={styles.quickIcon}>
            <Ionicons name="water-outline" size={22} color={Colors.water} />
          </View>
          <Text style={styles.quickText} numberOfLines={1}>{Strings.cup250}</Text>
        </Pressable>
        <Pressable
          onPress={() => addWater(500)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.quickButton, pressed ? styles.pressed : null]}
        >
          <View style={styles.quickIcon}>
            <Ionicons name="water" size={22} color={Colors.water} />
          </View>
          <Text style={styles.quickText} numberOfLines={1}>{Strings.cup500}</Text>
        </Pressable>
      </View>

      <SectionHeader
        title={'تسجيلات النهاردة'}
        action={
          logs.length > 0 ? (
            <View style={styles.countPill}>
              <Text style={styles.countText}>
                {`${formatArabicNumber(logs.length)} تسجيل`}
              </Text>
            </View>
          ) : null
        }
      />

      {logs.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <Ionicons name="water-outline" size={28} color={Colors.water} />
          </View>
          <Text style={styles.emptyText}>{Strings.waterEmptyMessage}</Text>
        </View>
      ) : (
        logs.map((item) => (
          <View key={item.id} style={styles.logRow}>
            <View style={styles.logIcon}>
              <Ionicons name="water" size={18} color={Colors.water} />
            </View>
            <Text style={styles.logAmount}>{formatArabicNumber(item.amount_ml)} مل</Text>
            <Text style={styles.logTime}>{formatDateTimeTime(new Date(item.logged_at))}</Text>
            <Pressable
              onPress={() => confirmDelete(item)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="حذف التسجيل"
              style={({ pressed }) => [styles.deleteButton, pressed ? styles.pressed : null]}
            >
              <Ionicons name="trash-outline" size={18} color={Colors.danger} />
            </Pressable>
          </View>
        ))
      )}
    </PageWrapper>
  );
}

const styles = StyleSheet.create({
  quickRow: {
    flexDirection: 'row-reverse',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  quickButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    height: 64,
    borderRadius: Spacing.radiusLg,
    borderWidth: 1,
    borderColor: Colors.water,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.sm,
  },
  pressed: {
    opacity: 0.8,
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.waterLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickText: {
    flexShrink: 1,
    fontSize: 14,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  countPill: {
    backgroundColor: Colors.waterLight,
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  countText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.card,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.waterLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyText: {
    ...TextStyles.bodySecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  logRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    paddingHorizontal: Spacing.md,
    minHeight: Spacing.touchMin + 12,
    marginBottom: Spacing.sm,
    ...Shadows.card,
  },
  logIcon: {
    width: 34,
    height: 34,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.waterLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logAmount: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    color: Colors.water,
    flexShrink: 0,
  },
  logTime: {
    ...TextStyles.small,
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    textAlign: 'left',
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ── كارت تقدم المياه ──
function WaterProgressCard({ todayMl, goalMl }) {
  // النسبة من الهدف — وبنقفلها على 100% لو عدّاها
  const safeGoal = goalMl > 0 ? goalMl : 0;
  const ratio = safeGoal > 0 ? Math.min(todayMl / safeGoal, 1) : 0;
  const percent = safeGoal > 0 ? Math.round((todayMl / safeGoal) * 100) : 0;
  const remaining = Math.max(safeGoal - todayMl, 0);
  const reached = safeGoal > 0 && todayMl >= safeGoal;

  return (
    <View style={progressStyles.card}>
      <View style={progressStyles.topRow}>
        <View style={progressStyles.labelRow}>
          <View style={progressStyles.iconCircle}>
            <Ionicons name="water" size={20} color={Colors.water} />
          </View>
          <Text style={progressStyles.label}>إجمالي النهاردة</Text>
        </View>
        <View style={progressStyles.percentPill}>
          <Text style={progressStyles.percentText}>{formatArabicNumber(percent)}٪</Text>
        </View>
      </View>

      <Text style={progressStyles.amount}>
        {formatArabicNumber(todayMl)}
        <Text style={progressStyles.unit}> مل</Text>
      </Text>

      {/* شريط التقدم */}
      <View style={progressStyles.track}>
        <View style={[progressStyles.fill, { width: `${Math.round(ratio * 100)}%` }]} />
      </View>

      <View style={progressStyles.footerRow}>
        <Text style={progressStyles.goal}>الهدف: {formatArabicNumber(goalMl)} مل</Text>
        <Text style={[progressStyles.remaining, reached ? progressStyles.reached : null]}>
          {reached
            ? 'وصلت للهدف 🎉'
            : `باقي ${formatArabicNumber(remaining)} مل`}
        </Text>
      </View>
    </View>
  );
}

const progressStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.waterLight,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
  },
  topRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  labelRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...TextStyles.bodySecondary,
    fontFamily: Fonts.semiBold,
    color: Colors.water,
  },
  percentPill: {
    backgroundColor: Colors.surface,
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  percentText: {
    fontSize: 13,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  amount: {
    fontSize: 40,
    fontFamily: Fonts.extraBold,
    color: Colors.water,
    marginTop: Spacing.sm,
  },
  unit: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  track: {
    height: 14,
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
  footerRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  goal: {
    ...TextStyles.small,
    color: Colors.water,
  },
  remaining: {
    ...TextStyles.small,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  reached: {
    color: Colors.success,
  },
});
