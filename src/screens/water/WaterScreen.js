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
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import * as waterService from '../../services/waterService';
import * as settingsService from '../../services/settingsService';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, TextStyles, Fonts } from '../../lib/theme';
import { formatArabicDate, formatArabicNumber, formatDateTimeTime } from '../../lib/dateTime';
import { showMessage } from '../../shared/showMessage';
import { PageWrapper, PageHeading } from '../../shared/PageWrapper';
import WaterProgressCard from '../../shared/WaterProgressCard';
import SectionHeader from '../../shared/SectionHeader';

export default function WaterScreen() {
  const { userId } = useAuth();
  const [logs, setLogs] = useState([]);
  const [goalMl, setGoalMl] = useState(2000);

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
    <PageWrapper>
      <PageHeading
        eyebrow={formatArabicDate(new Date())}
        title={'دفتر المياه'}
        description={Strings.waterTracker}
      />

      <WaterProgressCard todayMl={totalMl} goalMl={goalMl} />

      {/* زرار الكوب والزجاجة — نفس أزرار فلاتر */}
      <View style={styles.quickRow}>
        <Pressable onPress={() => addWater(250)} style={styles.quickButton}>
          <Ionicons name="water-outline" size={22} color={Colors.water} />
          <Text style={styles.quickText} numberOfLines={1}>{Strings.cup250}</Text>
        </Pressable>
        <Pressable onPress={() => addWater(500)} style={styles.quickButton}>
          <Ionicons name="water" size={22} color={Colors.water} />
          <Text style={styles.quickText} numberOfLines={1}>{Strings.cup500}</Text>
        </Pressable>
      </View>

      <SectionHeader title={'تسجيلات النهاردة'} />

      {logs.length === 0 ? (
        <Text style={styles.empty}>{Strings.waterEmptyMessage}</Text>
      ) : (
        logs.map((item) => (
          <View key={item.id} style={styles.logRow}>
            <Ionicons name="water" size={18} color={Colors.water} />
            <Text style={styles.logAmount}>{formatArabicNumber(item.amount_ml)} مل</Text>
            <Text style={styles.logTime}>{formatDateTimeTime(new Date(item.logged_at))}</Text>
            <Pressable onPress={() => confirmDelete(item)} hitSlop={8}>
              <Ionicons name="trash-outline" size={20} color={Colors.danger} />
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
    height: 52,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1,
    borderColor: Colors.water,
    backgroundColor: Colors.surface,
  },
  quickText: {
    flexShrink: 1,
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  empty: {
    ...TextStyles.bodySecondary,
    textAlign: 'center',
    marginTop: Spacing.lg,
  },
  logRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.lg,
    height: Spacing.touchMin + 8,
    marginBottom: Spacing.sm,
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
});
