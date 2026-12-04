// ── خريطة الصفحة ──
// المسار: /settings
// يقرأ/يكتب: settingsService, authService, medicationService, reminders
// الجداول: user_settings, profiles, medications, medication_schedules
// المكوّنات: ConditionChips, WaterGoalDialog, SectionNumber, SwitchRow

// ═══════════════════════════════════════════════════════════
// شاشة الإعدادات — «دفتر الضبط»
//
// منقولة من lib/screens/settings/settings_screen.dart في فلاتر.
// خمس أقسام مرقّمة: الأمراض المزمنة / الإشعارات + اختبار الصوت /
// أوقات المياه / هدف المياه / عن التطبيق + تسجيل الخروج.
//
// أي تغيير في الإشعارات بيتخزن في Supabase وبنعيد جدولة
// الإشعارات المتأثرة فوراً (شوف src/reminders.js).
// ═══════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import * as settingsService from '../../services/settingsService';
import * as authService from '../../services/authService';
import * as medicationService from '../../services/medicationService';
import {
  scheduleMedicationReminders,
  scheduleWaterReminders,
  scheduleVitalsReminder,
  showTestNotification,
  speak,
} from '../../reminders';
import { CONDITIONS } from '../../lib/conditions';
import { formatTime12h, formatArabicNumber } from '../../lib/dateTime';
import { Strings } from '../../lib/strings';
import { Colors, Spacing, TextStyles, Fonts } from '../../lib/theme';
import { showMessage } from '../../shared/showMessage';
import { PageWrapper } from '../../shared/PageWrapper';
import AppButton from '../../shared/AppButton';
import ConditionChips from './components/ConditionChips';
import WaterGoalDialog from './components/WaterGoalDialog';

export default function SettingsScreen() {
  const { userId, profile, setProfile, signOut, email } = useAuth();

  const [conditions, setConditions] = useState(profile?.chronic_conditions || []);
  const [settings, setSettings] = useState(null);
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);

  // تحميل الإعدادات أول ما الشاشة تفتح
  useEffect(() => {
    (async () => {
      try {
        setSettings(await settingsService.fetchSettings(userId));
      } catch (error) {
        showMessage(Strings.errorGeneric);
      }
    })();
  }, [userId]);

  async function saveConditions() {
    try {
      await authService.updateConditions(userId, conditions);
      // بنحدث البروفايل في الذاكرة عشان باقي الشاشات تشوف التغيير
      setProfile({ ...profile, chronic_conditions: conditions });
      showMessage(Strings.successConditionsSaved);
    } catch (error) {
      showMessage(Strings.errorGeneric);
    }
  }

  // ── إشعارات الأدوية ──
  async function toggleMedicationNotifications(enabled) {
    const next = { ...settings, medication_notifications_enabled: enabled };
    setSettings(next);
    await settingsService.setMedicationNotifications(userId, enabled);
    const [meds, scheds] = await Promise.all([
      medicationService.fetchMedications(),
      medicationService.fetchSchedules(),
    ]);
    scheduleMedicationReminders(userId, profile?.full_name || '', meds, scheds, enabled);
  }

  // ── إشعارات المياه ──
  async function toggleWaterNotifications(enabled) {
    const next = { ...settings, water_notifications_enabled: enabled };
    setSettings(next);
    await settingsService.setWaterNotifications(userId, enabled);
    scheduleWaterReminders(next.water_reminder_times, enabled);
  }

  // ── تنبيه القياس اليومي ──
  async function toggleVitalsReminder(enabled) {
    const next = { ...settings, vitals_reminder_enabled: enabled };
    setSettings(next);
    await settingsService.setVitalsReminder(userId, enabled);
    scheduleVitalsReminder(next.vitals_reminder_time, enabled);
  }

  function pickVitalsTime() {
    DateTimePickerAndroid.open({
      value: new Date(),
      mode: 'time',
      is24Hour: false,
      onChange: async (_event, picked) => {
        if (!picked) return;
        const hh = String(picked.getHours()).padStart(2, '0');
        const mm = String(picked.getMinutes()).padStart(2, '0');
        const time = `${hh}:${mm}`;
        const next = { ...settings, vitals_reminder_time: time };
        setSettings(next);
        await settingsService.updateVitalsReminderTime(userId, time);
        scheduleVitalsReminder(time, next.vitals_reminder_enabled);
      },
    });
  }

  // ── أوقات تذكير المياه ──
  function addWaterTime() {
    DateTimePickerAndroid.open({
      value: new Date(),
      mode: 'time',
      is24Hour: false,
      onChange: async (_event, picked) => {
        if (!picked) return;
        const hh = String(picked.getHours()).padStart(2, '0');
        const mm = String(picked.getMinutes()).padStart(2, '0');
        const time = `${hh}:${mm}`;
        if (settings.water_reminder_times.includes(time)) return;
        const times = [...settings.water_reminder_times, time].sort();
        const next = { ...settings, water_reminder_times: times };
        setSettings(next);
        await settingsService.updateWaterTimes(userId, times);
        scheduleWaterReminders(times, next.water_notifications_enabled);
      },
    });
  }

  async function removeWaterTime(time) {
    const times = settings.water_reminder_times.filter((t) => t !== time);
    const next = { ...settings, water_reminder_times: times };
    setSettings(next);
    await settingsService.updateWaterTimes(userId, times);
    scheduleWaterReminders(times, next.water_notifications_enabled);
  }

  // ── هدف المياه ──
  async function saveWaterGoal(goalMl) {
    const next = { ...settings, daily_water_goal_ml: goalMl };
    setSettings(next);
    setGoalDialogOpen(false);
    await settingsService.updateWaterGoal(userId, goalMl);
    showMessage(Strings.successSaved);
  }

  if (!settings) {
    return (
      <PageWrapper scroll={false}>
        <Text style={TextStyles.bodySecondary}>{Strings.loading}</Text>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      {/* ── كارت الملف الشخصي ── */}
      <View style={styles.profileCard}>
        <Text style={styles.profileName}>{profile?.full_name || ''}</Text>
        <Text style={styles.profileEmail}>{email || ''}</Text>
      </View>

      {/* ── ٠١ أمراضك المزمنة ── */}
      <SectionNumber number="٠١" title={Strings.conditionsSection} />
      <ConditionChips conditions={CONDITIONS} selected={conditions} onToggle={toggleCondition} />
      <AppButton title={Strings.saveConditions} onPress={saveConditions} style={{ marginTop: Spacing.md }} />

      {/* ── ٠٢ الإشعارات ── */}
      <SectionNumber number="٠٢" title={Strings.notificationsSection} />

      <SwitchRow
        label={Strings.medicationNotificationsLabel}
        description={Strings.medicationNotificationsDesc}
        value={settings.medication_notifications_enabled}
        onToggle={toggleMedicationNotifications}
      />
      <SwitchRow
        label={Strings.waterNotificationsLabel}
        description={Strings.waterNotificationsDesc}
        value={settings.water_notifications_enabled}
        onToggle={toggleWaterNotifications}
      />
      <SwitchRow
        label={Strings.vitalsReminderLabel}
        description={Strings.vitalsReminderDesc}
        value={settings.vitals_reminder_enabled}
        onToggle={toggleVitalsReminder}
      />

      {/* وقت تنبيه القياس */}
      <Pressable onPress={pickVitalsTime} style={styles.rowButton}>
        <Ionicons name="time-outline" size={20} color={Colors.primaryDark} />
        <Text style={styles.rowLabel}>{Strings.vitalsTimeLabel}</Text>
        <Text style={styles.rowValue}>{formatTime12h(settings.vitals_reminder_time)}</Text>
      </Pressable>

      {/* زرار الإشعار التجريبي + اختبار الصوت */}
      <Pressable onPress={showTestNotification} style={styles.rowButton}>
        <Ionicons name="notifications-outline" size={20} color={Colors.primaryDark} />
        <Text style={styles.rowLabel}>{'جرب إشعار دلوقتي'}</Text>
      </Pressable>
      <Pressable
        onPress={() => speak(Strings.notificationTestSpeech)}
        style={styles.rowButton}
      >
        <Ionicons name="volume-high" size={20} color={Colors.primaryDark} />
        <Text style={styles.rowLabel}>{'جرّب صوت الدواء'}</Text>
      </Pressable>

      {/* ── ٠٣ أوقات تذكير المياه ── */}
      <SectionNumber number="٠٣" title={Strings.waterTimesLabel} />
      <Text style={TextStyles.small}>{Strings.waterTimesDesc}</Text>
      <View style={styles.chipsRow}>
        {settings.water_reminder_times.length === 0 ? (
          <Text style={TextStyles.body}>{'مفيش أوقات مسجلة'}</Text>
        ) : (
          settings.water_reminder_times.map((time) => (
            <View key={time} style={styles.timeChip}>
              <Text style={styles.timeText}>{formatTime12h(time)}</Text>
              <Pressable onPress={() => removeWaterTime(time)} hitSlop={8}>
                <Ionicons name="close" size={16} color={Colors.water} />
              </Pressable>
            </View>
          ))
        )}
      </View>
      <Pressable onPress={addWaterTime} style={styles.rowButton}>
        <Ionicons name="add-circle-outline" size={20} color={Colors.water} />
        <Text style={[styles.rowLabel, { color: Colors.water }]}>{Strings.addTime}</Text>
      </Pressable>

      {/* ── ٠٤ هدف المياه اليومي ── */}
      <SectionNumber number="٠٤" title={Strings.waterGoalLabel} />
      <View style={styles.goalRow}>
        <Text style={styles.goalValue}>
          {formatArabicNumber(settings.daily_water_goal_ml)}
          <Text style={styles.goalUnit}> {Strings.waterGoalUnit}</Text>
        </Text>
        <Pressable onPress={() => setGoalDialogOpen(true)} style={styles.goalButton}>
          <Text style={styles.goalButtonText}>{Strings.editWaterGoal}</Text>
        </Pressable>
      </View>

      {/* ── ٠٥ عن التطبيق + الخروج ── */}
      <SectionNumber number="٠٥" title={Strings.aboutSection} />
      <Text style={[TextStyles.bodySecondary, { marginBottom: Spacing.xl }]}>
        {Strings.aboutText}
      </Text>
      <AppButton
        title={Strings.logout}
        variant="danger"
        onPress={confirmLogout}
      />

      {/* نافذة تغيير هدف المياه */}
      <WaterGoalDialog
        visible={goalDialogOpen}
        currentGoal={settings.daily_water_goal_ml}
        onCancel={() => setGoalDialogOpen(false)}
        onSave={saveWaterGoal}
      />
    </PageWrapper>
  );

  // دالة تشغيل/إيقاف مرض من الشرائح — معرفة جوه الكومبوننت
  function toggleCondition(key) {
    if (conditions.includes(key)) {
      setConditions(conditions.filter((c) => c !== key));
    } else {
      setConditions([...conditions, key]);
    }
  }

  function confirmLogout() {
    Alert.alert(Strings.logout, Strings.logoutQuestion, [
      { text: Strings.cancel, style: 'cancel' },
      {
        text: Strings.logout,
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
            // الـ AuthGate في _layout.js بيحوّل المستخدم لصفحة الدخول تلقائياً
          } catch (error) {
            showMessage(Strings.errorGeneric);
          }
        },
      },
    ]);
  }
}

// ── مكونات صغيرة مستخدمة في الشاشة ──

// عنوان قسم مرقّم — نفس ترقيم فلاتر بالأرقام العربية
function SectionNumber({ number, title }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionRule} />
      <Text style={styles.sectionNumber}>{number}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

// سطر مفتاح إشعار — عنوان + وصف + Switch
function SwitchRow({ label, description, value, onToggle }) {
  return (
    <View style={styles.switchRow}>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ true: Colors.primary, false: Colors.border }}
      />
      <View style={{ flex: 1 }}>
        <Text style={styles.switchLabel}>{label}</Text>
        <Text style={TextStyles.small}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    backgroundColor: Colors.primary,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  profileName: {
    fontSize: 22,
    fontFamily: Fonts.extraBold,
    color: Colors.surface,
  },
  profileEmail: {
    fontSize: 14,
    fontFamily: Fonts.regular,
    color: Colors.primaryLight,
    marginTop: Spacing.xs,
    textAlign: 'left',
    flexShrink: 1,
  },
  sectionRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.xxl,
    marginBottom: Spacing.lg,
  },
  sectionRule: {
    width: 24,
    height: 3,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primary,
  },
  sectionNumber: {
    fontSize: 18,
    fontFamily: Fonts.extraBold,
    color: Colors.primary,
  },
  sectionTitle: {
    ...TextStyles.heading,
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  switchLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
  },
  rowButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    height: Spacing.touchMin,
    marginBottom: Spacing.sm,
  },
  rowLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    flex: 1,
  },
  rowValue: {
    ...TextStyles.body,
    color: Colors.primaryDark,
    flexShrink: 1,
    minWidth: 0,
  },
  chipsRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  timeChip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.waterLight,
    borderRadius: Spacing.radiusSm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  timeText: {
    ...TextStyles.body,
    color: Colors.water,
    fontFamily: Fonts.bold,
  },
  goalRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    flexWrap: 'wrap',
    backgroundColor: Colors.waterLight,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.lg,
  },
  goalValue: {
    fontSize: 34,
    fontFamily: Fonts.extraBold,
    color: Colors.water,
    flexShrink: 1,
    minWidth: 0,
  },
  goalUnit: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  goalButton: {
    borderWidth: 1,
    borderColor: Colors.water,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.lg,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalButtonText: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
});
