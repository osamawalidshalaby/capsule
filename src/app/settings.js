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

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Platform, Pressable, StyleSheet, Switch, Text, View, Modal } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { settingsService, authService, medicationService, appointmentService } from '../services/api';
import { ensureNotificationPermission, getExactAlarmPermission, getNotificationPermission, openAppSettings, openNotificationSettings, openTtsSettings, requestExactAlarmPermission, rescheduleAllReminders, scheduleMedicationReminders, scheduleWaterReminders, scheduleVitalsReminder, showTestNotification, speak } from '../reminders';
import { CONDITIONS } from '../lib/health';
import { formatTime12h, formatArabicNumber, parseFlexibleInt } from '../lib/utils';
import { Strings } from '../lib/strings';
import { Colors, Shadows, Spacing, TextStyles, Fonts } from '../lib/theme';
import { showMessage, PageWrapper, ScreenHeader, AppButton, ConditionChips, AppTextField } from '../shared/ui';

let permissionAlertShown = false;

// قراءة صلاحيات الإشعارات والتنبيهات الدقيقة مع بعض
async function readPermissions() {
  const notif = await getNotificationPermission();
  const exact =
    Platform.OS === 'android'
      ? await getExactAlarmPermission()
      : { granted: true, canAskAgain: false, status: 'granted' };
  return { notif, exact };
}

export default function SettingsScreen() {
  const { userId, profile, setProfile, signOut, email } = useAuth();

  const [conditions, setConditions] = useState(profile?.chronic_conditions || []);
  const [settings, setSettings] = useState(null);
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(null);
  const [exactAlarmPermission, setExactAlarmPermission] = useState(null);
  const permissionRef = useRef({ notif: null, exact: null });
  const exactAlarmPromptedRef = useRef(false);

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

  // قراءة حالة الصلاحيات أول ما الشاشة تفتح + تنبيه لو الإشعارات مقفولة
  useEffect(() => {
    let active = true;
    (async () => {
      const { notif, exact } = await readPermissions();
      if (!active) return;
      permissionRef.current = { notif: notif.granted, exact: exact.granted };
      setNotificationPermission(notif);
      setExactAlarmPermission(exact);

      if (!notif.granted && !permissionAlertShown) {
        permissionAlertShown = true;
        Alert.alert(
          Strings.notificationPermissionNeededTitle,
          Strings.notificationPermissionNeededBody,
          [
            { text: Strings.cancel, style: 'cancel' },
            { text: Strings.openSettings, onPress: () => { openNotificationSettings(); } },
          ]
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // إعادة جدولة كل التذكيرات (بعد تفعيل صلاحية أو تغيير إعدادات النظام)
  const fullReschedule = useCallback(
    async (settingsOverride) => {
      const target = settingsOverride || settings;
      if (!userId || !target) return;
      try {
        const [meds, scheds, appts] = await Promise.all([
          medicationService.fetchMedications(),
          medicationService.fetchSchedules(),
          appointmentService.fetchAppointments(),
        ]);
        await rescheduleAllReminders({
          userId,
          fullName: profile?.full_name || '',
          settings: target,
          medications: meds,
          schedules: scheds,
          appointments: appts,
          force: true,
        });
      } catch (error) {
        console.warn('تعذّرت إعادة جدولة التذكيرات.', error);
      }
    },
    [settings, userId, profile]
  );

  // لما المستخدم يرجع من إعدادات النظام: نحدّث الحالة ونعيد الجدولة لو صلاحية اتفعلت
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextState) => {
      if (nextState !== 'active') return;
      const before = permissionRef.current;
      const { notif, exact } = await readPermissions();
      permissionRef.current = { notif: notif.granted, exact: exact.granted };
      setNotificationPermission(notif);
      setExactAlarmPermission(exact);

      const becameGranted =
        (before.notif === false && notif.granted) || (before.exact === false && exact.granted);
      if (becameGranted && settings) {
        fullReschedule();
      }
    });
    return () => subscription.remove();
  }, [fullReschedule, settings]);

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

  // ── الصلاحيات ──
  // بتتأكد إن صلاحية الإشعارات مفعّلة، ولو مش مفعّلة بتطلبها أو تفتح الإعدادات
  async function ensurePermissionOrAlert() {
    const result = await ensureNotificationPermission();
    setNotificationPermission(result);
    permissionRef.current = { ...permissionRef.current, notif: result.granted };
    if (result.granted) return true;

    Alert.alert(
      Strings.notificationPermissionNeededTitle,
      Strings.notificationPermissionNeededBody,
      [
        { text: Strings.cancel, style: 'cancel' },
        { text: Strings.openSettings, onPress: () => { openNotificationSettings(); } },
      ]
    );
    return false;
  }

  // تنبيه لطيف أول مرة عن «التنبيهات الدقيقة» عشان التذكير ميتأخرش
  async function ensureExactAlarmOrPrompt() {
    if (Platform.OS !== 'android') return;
    const exact = await getExactAlarmPermission();
    setExactAlarmPermission(exact);
    permissionRef.current = { ...permissionRef.current, exact: exact.granted };
    if (exact.granted || exactAlarmPromptedRef.current) return;

    exactAlarmPromptedRef.current = true;
    Alert.alert(Strings.exactAlarmNeededTitle, Strings.exactAlarmNeededBody, [
      { text: Strings.cancel, style: 'cancel' },
      {
        text: Strings.openSettings,
        onPress: async () => {
          const result = await requestExactAlarmPermission();
          setExactAlarmPermission(result);
          permissionRef.current = { ...permissionRef.current, exact: result.granted };
          if (result.granted) {
            showMessage(Strings.exactAlarmEnabledToast);
            fullReschedule();
          }
        },
      },
    ]);
  }

  async function handleNotificationPermissionPress() {
    const current = await getNotificationPermission();
    setNotificationPermission(current);
    permissionRef.current = { ...permissionRef.current, notif: current.granted };

    if (current.granted) {
      await openNotificationSettings();
      return;
    }

    if (current.canAskAgain && !current.channelBlocked) {
      const result = await ensureNotificationPermission();
      setNotificationPermission(result);
      permissionRef.current = { ...permissionRef.current, notif: result.granted };
      if (result.granted) {
        showMessage(Strings.notificationEnabledToast);
        fullReschedule();
        return;
      }
    }

    Alert.alert(
      Strings.notificationPermissionNeededTitle,
      Strings.notificationPermissionNeededBody,
      [
        { text: Strings.cancel, style: 'cancel' },
        { text: Strings.openSettings, onPress: () => { openNotificationSettings(); } },
      ]
    );
  }

  async function handleExactAlarmPress() {
    if (Platform.OS !== 'android') return;
    const current = await getExactAlarmPermission();
    setExactAlarmPermission(current);
    permissionRef.current = { ...permissionRef.current, exact: current.granted };

    if (current.granted) {
      await openAppSettings();
      return;
    }

    const result = await requestExactAlarmPermission();
    setExactAlarmPermission(result);
    permissionRef.current = { ...permissionRef.current, exact: result.granted };
    if (result.granted) {
      showMessage(Strings.exactAlarmEnabledToast);
      fullReschedule();
    }
  }

  // ── تجربة الإشعار والصوت ──
  function testSpeechText() {
    const name = profile?.full_name?.trim();
    return name ? `يا ${name}، ${Strings.notificationTestSpeech}` : Strings.notificationTestSpeech;
  }

  async function handleTestNotification() {
    const allowed = await ensurePermissionOrAlert();
    if (!allowed) return;

    const sent = await showTestNotification(testSpeechText());
    if (sent) {
      showMessage(Strings.testNotificationSent);
    } else {
      Alert.alert(Strings.testNotificationFailedTitle, Strings.testNotificationFailedBody);
    }
  }

  function handleTestSpeech() {
    let settled = false;
    let timer = null;

    const fail = () => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      Alert.alert(Strings.testSpeechFailedTitle, Strings.testSpeechFailedBody, [
        { text: Strings.cancel, style: 'cancel' },
        { text: Strings.openTtsSettings, onPress: () => { openTtsSettings(); } },
      ]);
    };

    // لو النطق ما بدأش خلال ٥ ثواني نعتبره فشل (محرك TTS ناقص مثلاً)
    timer = setTimeout(fail, 5000);

    speak(testSpeechText(), {
      onStart: () => {
        settled = true;
        if (timer) clearTimeout(timer);
      },
      onDone: () => {
        settled = true;
        if (timer) clearTimeout(timer);
      },
      onError: fail,
    }).then((accepted) => {
      if (!accepted) fail();
    });
  }

  // ── إشعارات الأدوية ──
  async function toggleMedicationNotifications(enabled) {
    if (enabled) {
      if (!(await ensurePermissionOrAlert())) return;
      await ensureExactAlarmOrPrompt();
    }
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
    if (enabled) {
      if (!(await ensurePermissionOrAlert())) return;
      await ensureExactAlarmOrPrompt();
    }
    const next = { ...settings, water_notifications_enabled: enabled };
    setSettings(next);
    await settingsService.setWaterNotifications(userId, enabled);
    scheduleWaterReminders(next.water_reminder_times, enabled);
  }

  // ── تنبيه القياس اليومي ──
  async function toggleVitalsReminder(enabled) {
    if (enabled) {
      if (!(await ensurePermissionOrAlert())) return;
      await ensureExactAlarmOrPrompt();
    }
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
        <ScreenHeader title={Strings.settingsTitle} subtitle={Strings.settingsEyebrow} />
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>{Strings.loading}</Text>
        </View>
      </PageWrapper>
    );
  }

  const initial = (profile?.full_name || '').trim().charAt(0);

  return (
    <PageWrapper>
      <ScreenHeader title={Strings.settingsTitle} subtitle={Strings.settingsEyebrow} />

      {/* ── كارت الملف الشخصي ── */}
      <View style={styles.profileCard}>
        <View style={styles.profileDecor} />
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.profileText}>
          <Text style={styles.profileName}>{profile?.full_name || ''}</Text>
          <Text style={styles.profileEmail} numberOfLines={1}>{email || ''}</Text>
        </View>
        <View style={styles.profileBadge}>
          <Ionicons name="person" size={16} color="#FFFFFF" />
        </View>
      </View>

      {/* ── ٠١ أمراضك المزمنة ── */}
      <SectionNumber number="٠١" title={Strings.conditionsSection} />
      <View style={styles.card}>
        <ConditionChips conditions={CONDITIONS} selected={conditions} onToggle={toggleCondition} />
        <AppButton
          title={Strings.saveConditions}
          icon="checkmark"
          onPress={saveConditions}
          style={{ marginTop: Spacing.lg }}
        />
      </View>

      {/* ── ٠٢ الإشعارات ── */}
      <SectionNumber number="٠٢" title={Strings.notificationsSection} />

      <View style={styles.cardPlain}>
        <RowLink
          icon={notificationPermission?.granted ? 'notifications' : 'notifications-off'}
          label={Strings.notificationPermissionLabel}
          value={
            notificationPermission
              ? notificationPermission.granted
                ? Strings.notificationPermissionGranted
                : Strings.notificationPermissionDenied
              : '…'
          }
          valueColor={
            notificationPermission
              ? notificationPermission.granted
                ? Colors.success
                : Colors.danger
              : Colors.textSecondary
          }
          onPress={handleNotificationPermissionPress}
        />
        {Platform.OS === 'android' ? (
          <RowLink
            icon={exactAlarmPermission?.granted ? 'alarm' : 'alarm-outline'}
            label={Strings.exactAlarmLabel}
            value={
              exactAlarmPermission
                ? exactAlarmPermission.granted
                  ? Strings.notificationPermissionGranted
                  : Strings.notificationPermissionDenied
                : '…'
            }
            valueColor={
              exactAlarmPermission
                ? exactAlarmPermission.granted
                  ? Colors.success
                  : Colors.warning
                : Colors.textSecondary
            }
            onPress={handleExactAlarmPress}
          />
        ) : null}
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
        <RowLink
          icon="time-outline"
          label={Strings.vitalsTimeLabel}
          value={formatTime12h(settings.vitals_reminder_time)}
          onPress={pickVitalsTime}
        />
        <RowLink
          icon="notifications-outline"
          label={'جرب إشعار دلوقتي'}
          onPress={handleTestNotification}
        />
        <RowLink
          icon="volume-high"
          label={'جرّب صوت الدواء'}
          onPress={handleTestSpeech}
          last
        />
      </View>

      {/* ── ٠٣ أوقات تذكير المياه ── */}
      <SectionNumber number="٠٣" title={Strings.waterTimesLabel} />
      <Text style={styles.sectionHint}>{Strings.waterTimesDesc}</Text>
      <View style={styles.card}>
        <View style={styles.chipsRow}>
          {settings.water_reminder_times.length === 0 ? (
            <Text style={styles.emptyChips}>{'مفيش أوقات مسجلة'}</Text>
          ) : (
            settings.water_reminder_times.map((time) => (
              <View key={time} style={styles.timeChip}>
                <Text style={styles.timeText}>{formatTime12h(time)}</Text>
                <Pressable
                  onPress={() => removeWaterTime(time)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="حذف الوقت"
                  style={styles.chipClose}
                >
                  <Ionicons name="close" size={14} color={Colors.water} />
                </Pressable>
              </View>
            ))
          )}
        </View>
        <Pressable
          onPress={addWaterTime}
          accessibilityRole="button"
          style={({ pressed }) => [styles.addTimeRow, pressed ? styles.pressed : null]}
        >
          <Ionicons name="add-circle-outline" size={20} color={Colors.water} />
          <Text style={styles.addTimeText}>{Strings.addTime}</Text>
        </Pressable>
      </View>

      {/* ── ٠٤ هدف المياه اليومي ── */}
      <SectionNumber number="٠٤" title={Strings.waterGoalLabel} />
      <View style={styles.goalCard}>
        <View style={styles.goalIcon}>
          <Ionicons name="water" size={22} color={Colors.water} />
        </View>
        <View style={styles.goalTextWrap}>
          <Text style={styles.goalLabel}>{Strings.waterGoalLabel}</Text>
          <Text style={styles.goalValue}>
            {formatArabicNumber(settings.daily_water_goal_ml)}
            <Text style={styles.goalUnit}> {Strings.waterGoalUnit}</Text>
          </Text>
        </View>
        <Pressable
          onPress={() => setGoalDialogOpen(true)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.goalButton, pressed ? styles.pressed : null]}
        >
          <Text style={styles.goalButtonText}>{Strings.editWaterGoal}</Text>
        </Pressable>
      </View>

      {/* ── ٠٥ عن التطبيق + الخروج ── */}
      <SectionNumber number="٠٥" title={Strings.aboutSection} />
      <View style={styles.aboutCard}>
        <Ionicons name="information-circle-outline" size={22} color={Colors.primaryDark} />
        <Text style={styles.aboutText}>{Strings.aboutText}</Text>
      </View>
      <AppButton
        title={Strings.logout}
        icon="log-out-outline"
        variant="danger"
        onPress={confirmLogout}
        style={{ marginTop: Spacing.lg }}
      />

      {/* نافذة تغيير هدف المياه — key بيصفّر الحقل كل مرة تفتح */}
      <WaterGoalDialog
        key={goalDialogOpen ? 'goal-open' : 'goal-closed'}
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

// عنوان قسم مرقّم — رقم في دايرة + العنوان
function SectionNumber({ number, title }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionNumberBadge}>
        <Text style={styles.sectionNumber}>{number}</Text>
      </View>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

// سطر مفتاح إشعار — عنوان + وصف + Switch
function SwitchRow({ label, description, value, onToggle }) {
  return (
    <View style={[styles.switchRow, styles.rowDivider]}>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ true: Colors.primary, false: Colors.border }}
        thumbColor="#FFFFFF"
      />
      <View style={styles.switchTextWrap}>
        <Text style={styles.switchLabel}>{label}</Text>
        <Text style={styles.switchDesc}>{description}</Text>
      </View>
    </View>
  );
}

// سطر قابل للضغط — أيقونة + عنوان + قيمة + سهم
function RowLink({ icon, label, value, valueColor, onPress, last }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.rowLink,
        last ? null : styles.rowDivider,
        pressed ? styles.rowPressed : null,
      ]}
    >
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={19} color={Colors.primaryDark} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      {value ? (
        <Text style={[styles.rowValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
      ) : null}
      <Ionicons name="chevron-back" size={18} color={Colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    ...TextStyles.bodySecondary,
  },
  profileCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.primary,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
    overflow: 'hidden',
    ...Shadows.raised,
  },
  profileDecor: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.07)',
    top: -70,
    left: -40,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: Spacing.radiusFull,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontSize: 24,
    fontFamily: Fonts.extraBold,
    color: '#FFFFFF',
  },
  profileText: {
    flex: 1,
    minWidth: 0,
  },
  profileName: {
    fontSize: 21,
    fontFamily: Fonts.extraBold,
    color: '#FFFFFF',
  },
  profileEmail: {
    fontSize: 13,
    fontFamily: Fonts.regular,
    color: Colors.primaryLight,
    marginTop: 2,
    textAlign: 'left',
  },
  profileBadge: {
    width: 34,
    height: 34,
    borderRadius: Spacing.radiusFull,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sectionRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.xxl,
    marginBottom: Spacing.md,
  },
  sectionNumberBadge: {
    minWidth: 38,
    height: 32,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  sectionNumber: {
    fontSize: 15,
    fontFamily: Fonts.extraBold,
    color: Colors.primaryDark,
  },
  sectionTitle: {
    ...TextStyles.heading,
    flex: 1,
  },
  sectionHint: {
    ...TextStyles.small,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  cardPlain: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: Spacing.radiusLg,
    paddingHorizontal: Spacing.lg,
    ...Shadows.card,
  },
  switchRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    minHeight: Spacing.touchMin + 12,
  },
  switchTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  switchLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
  },
  switchDesc: {
    ...TextStyles.small,
    marginTop: 1,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSoft,
  },
  rowLink: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: Spacing.touchMin + 8,
    paddingVertical: Spacing.sm,
  },
  rowPressed: {
    opacity: 0.65,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    flex: 1,
    minWidth: 0,
  },
  rowValue: {
    ...TextStyles.body,
    fontFamily: Fonts.bold,
    color: Colors.primaryDark,
    flexShrink: 1,
  },
  chipsRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  emptyChips: {
    ...TextStyles.bodySecondary,
  },
  timeChip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.waterLight,
    borderRadius: Spacing.radiusFull,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  timeText: {
    ...TextStyles.body,
    color: Colors.water,
    fontFamily: Fonts.bold,
  },
  chipClose: {
    width: 22,
    height: 22,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTimeRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: Spacing.touchMin,
    marginTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSoft,
    paddingTop: Spacing.sm,
  },
  addTimeText: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  goalCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.waterLight,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
  },
  goalIcon: {
    width: 46,
    height: 46,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  goalLabel: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
    color: Colors.water,
  },
  goalValue: {
    fontSize: 30,
    fontFamily: Fonts.extraBold,
    color: Colors.water,
    marginTop: 1,
  },
  goalUnit: {
    fontSize: 15,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  goalButton: {
    borderWidth: 1,
    borderColor: Colors.water,
    borderRadius: Spacing.radiusMd,
    paddingHorizontal: Spacing.md,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    flexShrink: 0,
  },
  goalButtonText: {
    fontSize: 14,
    fontFamily: Fonts.bold,
    color: Colors.water,
  },
  pressed: {
    opacity: 0.8,
  },
  aboutCard: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: Spacing.md,
    backgroundColor: Colors.primaryLight,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
  },
  aboutText: {
    ...TextStyles.bodySecondary,
    flex: 1,
    lineHeight: 22,
  },
});

// ── نافذة هدف المياه ──
function WaterGoalDialog({ visible, currentGoal, onCancel, onSave }) {
  const [value, setValue] = useState(String(currentGoal));
  const [error, setError] = useState(null);

  function save() {
    const goal = parseFlexibleInt(value);
    // هدف معقول: من كوبين لثلاثة لترات
    if (!goal || goal < 500 || goal > 5000) {
      setError('اكتب هدف بين 500 و 5000 مل');
      return;
    }
    setError(null);
    onSave(goal);
  }

  return (
    <Modal visible={visible} transparent={true} animationType="fade" onRequestClose={onCancel}>
      <View style={dialogStyles.backdrop}>
        <View style={dialogStyles.box}>
          <View style={dialogStyles.header}>
            <View style={dialogStyles.iconCircle}>
              <Ionicons name="water" size={24} color={Colors.water} />
            </View>
            <View style={dialogStyles.headerText}>
              <Text style={dialogStyles.title}>{Strings.editWaterGoal}</Text>
              <Text style={dialogStyles.subtitle}>{Strings.waterGoalLabel}</Text>
            </View>
          </View>

          <AppTextField
            label={`${Strings.waterGoalLabel} (${Strings.waterGoalUnit})`}
            value={value}
            onChangeText={(v) => setValue(v)}
            error={error}
            keyboardType="number-pad"
          />
          <View style={dialogStyles.row}>
            <AppButton
              title={Strings.cancel}
              variant="secondary"
              onPress={onCancel}
              style={{ flex: 1 }}
            />
            <View style={{ width: Spacing.md }} />
            <AppButton title={Strings.save} onPress={save} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const dialogStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  box: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: Spacing.xl,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: Spacing.radiusFull,
    backgroundColor: Colors.waterLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
  },
  subtitle: {
    ...TextStyles.bodySecondary,
    marginTop: 2,
  },
  row: {
    flexDirection: 'row-reverse',
    marginTop: Spacing.sm,
  },
});
