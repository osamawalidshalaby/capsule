// التذكيرات والصوت — أهم ميزة في كبسولة
// 1) إشعارات محلية مجدولة (expo-notifications) بتشتغل بدون إنترنت.
// 2) نطق صوتي بالعربي (expo-speech) لما إشعار دواء يوصل والتطبيق شغال.

import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as Speech from 'expo-speech';
import { Linking, Platform, ToastAndroid } from 'react-native';
import { Strings } from './lib/strings';
import { doseService } from './services/api';

const CHANNEL_ID = 'capsule_reminders';
const MEDICATION_CATEGORY = 'capsule_medication';
const TAKEN_ACTION = 'capsule_taken';
const SPEECH_REPEAT = 2;
const APP_PACKAGE = Constants.expoConfig?.android?.package || 'com.kabsoula.capsule';
const WEB_PERMISSION = { granted: true, canAskAgain: false, status: 'granted', channelBlocked: false };

let reminderChannel = {};
let medicationCategoryReady = false;
let lastFullRescheduleAt = 0;

// شكل الإشعار والشاشة مفتوحة: بانر + صوت
if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch (error) {
    console.warn('تعذّر تسجيل معالج الإشعارات.', error);
  }
}

// ── أدوات مساعدة ──

function parseReminderTime(time) {
  if (typeof time !== 'string') return null;
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(time.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

function formatReminderTime({ hour, minute }) {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

// قناة أندرويد واحدة لكل التذكيرات
async function ensureReminderChannel() {
  if (Platform.OS !== 'android') return {};
  // Expo Go في SDK 58 بيرفض القنوات المخصصة
  if (isRunningInExpoGo()) return {};
  if (reminderChannel.channelId) return reminderChannel;

  try {
    const channel = await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'تذكيرات كبسولة',
      description: 'تذكيرات الأدوية والمياه ومواعيد الدكاترة',
      importance: Notifications.AndroidImportance.HIGH,
      enableVibrate: true,
      vibrationPattern: [0, 250, 250, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
    reminderChannel = { channelId: channel?.id || CHANNEL_ID };
  } catch (error) {
    console.warn('تعذّر إنشاء قناة كبسولة. ستُستخدم القناة الافتراضية.', error);
    return {};
  }
  return reminderChannel;
}

// زر «تناولتها» اللي بيظهر تحت إشعار الدواء
async function ensureMedicationCategory() {
  if (medicationCategoryReady) return;
  try {
    await Notifications.setNotificationCategoryAsync(MEDICATION_CATEGORY, [
      {
        identifier: TAKEN_ACTION,
        buttonTitle: 'تناولتها',
        options: { opensAppToForeground: true },
      },
    ]);
    medicationCategoryReady = true;
  } catch (error) {
    console.warn('تعذّر تسجيل زر «تناولتها» في الإشعار.', error);
  }
}

// ── الصلاحيات والإعدادات ──

async function isReminderChannelBlocked() {
  if (Platform.OS !== 'android') return false;
  try {
    const channel = await Notifications.getNotificationChannelAsync(CHANNEL_ID);
    return !!channel && Number(channel.importance) <= 0;
  } catch (error) {
    return false;
  }
}

function isGranted(response) {
  if (response?.status === 'granted') return true;
  return (
    Platform.OS === 'ios' &&
    response?.ios?.status === Notifications.IosAuthorizationStatus?.PROVISIONAL
  );
}

function permissionFrom(response) {
  return {
    granted: isGranted(response),
    canAskAgain: response?.canAskAgain !== false,
    status: response?.status || 'undetermined',
    channelBlocked: false,
  };
}

export async function getNotificationPermission() {
  if (Platform.OS === 'web') return WEB_PERMISSION;
  try {
    const response = await Notifications.getPermissionsAsync();
    const permission = permissionFrom(response);
    if (permission.granted && (await isReminderChannelBlocked())) {
      return { granted: false, canAskAgain: false, status: 'denied', channelBlocked: true };
    }
    return permission;
  } catch (error) {
    console.warn('تعذّر قراءة صلاحية الإشعارات.', error);
    return { granted: false, canAskAgain: true, status: 'undetermined', channelBlocked: false };
  }
}

export async function ensureNotificationPermission({ request = true } = {}) {
  if (Platform.OS === 'web') return WEB_PERMISSION;

  // أندرويد 13+ لازم القناة تكون موجودة قبل طلب الصلاحية
  await ensureReminderChannel();
  const current = await getNotificationPermission();
  if (current.granted || !request || !current.canAskAgain) return current;

  try {
    return permissionFrom(await Notifications.requestPermissionsAsync());
  } catch (error) {
    console.warn('تعذّر طلب صلاحية الإشعارات.', error);
    return getNotificationPermission();
  }
}

export async function openAppSettings() {
  try {
    await Linking.openSettings();
    return true;
  } catch (error) {
    console.warn('تعذّر فتح إعدادات التطبيق.', error);
    return false;
  }
}

export async function openNotificationSettings() {
  if (Platform.OS === 'android') {
    try {
      await Linking.sendIntent('android.settings.CHANNEL_NOTIFICATION_SETTINGS', [
        { key: 'android.provider.extra.APP_PACKAGE', value: APP_PACKAGE },
        { key: 'android.provider.extra.CHANNEL_ID', value: CHANNEL_ID },
      ]);
      return true;
    } catch (error) {
      console.warn('تعذّر فتح إعدادات قناة الإشعارات.', error);
    }
  }
  return openAppSettings();
}

export async function openTtsSettings() {
  if (Platform.OS === 'android') {
    try {
      await Linking.sendIntent('com.android.settings.TTS_SETTINGS');
      return true;
    } catch (error) {
      console.warn('تعذّر فتح إعدادات النطق الصوتي.', error);
    }
  }
  return openAppSettings();
}

function exactAlarmFrom(response) {
  return {
    granted: response?.status === 'granted',
    canAskAgain: response?.canAskAgain !== false,
    status: response?.status || 'denied',
  };
}

export async function getExactAlarmPermission() {
  if (Platform.OS !== 'android') {
    return { granted: true, canAskAgain: false, status: 'granted' };
  }
  try {
    return exactAlarmFrom(await Notifications.getExactAlarmPermissionsAsync());
  } catch (error) {
    console.warn('تعذّر قراءة صلاحية التنبيهات الدقيقة.', error);
    return { granted: false, canAskAgain: false, status: 'denied' };
  }
}

export async function requestExactAlarmPermission() {
  if (Platform.OS !== 'android') {
    return { granted: true, canAskAgain: false, status: 'granted' };
  }
  try {
    return exactAlarmFrom(await Notifications.requestExactAlarmPermissionsAsync());
  } catch (error) {
    console.warn('تعذّر طلب صلاحية التنبيهات الدقيقة.', error);
    return getExactAlarmPermission();
  }
}

// ── الجدولة ──

// على أندرويد بنستخدم نظام «المنبه» عشان الإشعار ييجي في ميعاده بالظبط
function alarmDelivery() {
  return Platform.OS === 'android' ? { delivery: 'alarmClock' } : {};
}

// حذف التذكيرات القديمة اللي ليها نفس البادئة ومش موجودة في القائمة المطلوبة
async function cancelStale(prefix, keep) {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const stale = (scheduled || []).filter(
      (request) =>
        typeof request?.identifier === 'string' &&
        request.identifier.startsWith(prefix) &&
        !keep.has(request.identifier)
    );
    for (const request of stale) {
      try {
        await Notifications.cancelScheduledNotificationAsync(request.identifier);
      } catch (error) {
        console.warn(`تعذّر حذف التذكير ${request.identifier}.`, error);
      }
    }
  } catch (error) {
    console.warn('تعذّر قراءة التذكيرات المجدولة.', error);
  }
}

async function scheduleDaily(identifier, content, { hour, minute }, channel) {
  await Notifications.scheduleNotificationAsync({
    identifier,
    content,
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      ...channel,
      ...alarmDelivery(),
    },
  });
}

async function scheduleOnce(identifier, body, date, channel) {
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: { title: Strings.notificationAppointmentTitle, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      ...channel,
      ...alarmDelivery(),
    },
  });
}

export async function initNotifications() {
  if (Platform.OS === 'web') return;
  await ensureReminderChannel();
  await ensureMedicationCategory();
  await ensureNotificationPermission();
}

// ── النطق الصوتي ──

export async function speak(text, options = {}) {
  const value = typeof text === 'string' ? text.trim() : '';
  if (!value) return false;

  const { onStart, onDone, onError } = options || {};
  const maxLength = Speech.maxSpeechInputLength;
  const safeValue =
    typeof maxLength === 'number' && maxLength > 0 && value.length > maxLength
      ? value.slice(0, maxLength)
      : value;

  const reportError = (error) => {
    console.warn('تعذّر تشغيل النطق الصوتي.', error);
    if (typeof onError === 'function') onError(error);
  };

  try {
    await Speech.stop().catch(() => {});
    let started = false;

    // بننطق النص مرتين ورا بعض (SPEECH_REPEAT = 2)
    const say = (remaining) => {
      try {
        Speech.speak(safeValue, {
          language: 'ar',
          volume: 1.0,
          rate: 0.95,
          onStart: () => {
            if (started) return;
            started = true;
            if (typeof onStart === 'function') onStart();
          },
          onDone: () => {
            if (remaining > 1) {
              setTimeout(() => say(remaining - 1), 400);
            } else if (typeof onDone === 'function') {
              onDone();
            }
          },
          onError: reportError,
        });
      } catch (error) {
        reportError(error);
      }
    };

    say(SPEECH_REPEAT);
    return true;
  } catch (error) {
    reportError(error);
    return false;
  }
}

// «يا محمود أحمد، ده ميعاد دواء أوجمنتين.»
export function buildSpeechText(fullName, medicationName) {
  const name = typeof fullName === 'string' ? fullName.trim() : '';
  const med = typeof medicationName === 'string' ? medicationName.trim() : '';
  return (name ? `يا ${name}، ` : '') + `ده ميعاد دواء ${med}.`;
}

// ── 1) تذكيرات الأدوية ──

export async function scheduleMedicationReminders(owner, fullName, medications, schedules, enabled) {
  if (Platform.OS === 'web') return;

  const slots = new Map();
  if (enabled) {
    const safeMedications = Array.isArray(medications) ? medications : [];
    const safeSchedules = Array.isArray(schedules) ? schedules : [];

    for (const med of safeMedications) {
      if (!med || !med.is_active || med.user_id !== owner) continue;
      const medName = typeof med.name === 'string' ? med.name.trim() : '';
      if (!medName) continue;

      const speech = buildSpeechText(fullName, medName);
      const dosage = typeof med.dosage === 'string' ? med.dosage.trim() : '';
      const body = dosage ? `${speech} ${dosage}` : speech;

      for (const schedule of safeSchedules) {
        if (!schedule || !schedule.is_enabled || schedule.medication_id !== med.id) continue;
        const parsed = parseReminderTime(schedule.reminder_time);
        if (!parsed) continue;

        const time = formatReminderTime(parsed);
        const identifier = `med|${med.id}|${time}`;
        slots.set(identifier, { identifier, speech, body, parsed, medicationId: med.id });
      }
    }
  }

  const channel = await ensureReminderChannel();
  await ensureMedicationCategory();
  for (const slot of slots.values()) {
    try {
      await scheduleDaily(
        slot.identifier,
        {
          title: Strings.notificationMedicationTitle,
          body: slot.body,
          categoryIdentifier: MEDICATION_CATEGORY,
          data: {
            kind: 'medication',
            speech: slot.speech,
            userId: owner,
            medicationId: slot.medicationId,
            hour: slot.parsed.hour,
            minute: slot.parsed.minute,
          },
        },
        slot.parsed,
        channel
      );
    } catch (error) {
      console.warn(`تعذّر جدولة تذكير الدواء ${slot.identifier}.`, error);
    }
  }

  await cancelStale('med|', new Set(slots.keys()));
}

// ── 2) تذكيرات المياه ──

export async function scheduleWaterReminders(times, enabled) {
  if (Platform.OS === 'web') return;

  const desired = new Map();
  if (enabled) {
    for (const time of Array.isArray(times) ? times : []) {
      const parsed = parseReminderTime(time);
      if (!parsed) continue;
      desired.set(`water|${formatReminderTime(parsed)}`, parsed);
    }
  }

  const channel = await ensureReminderChannel();
  for (const [identifier, parsed] of desired) {
    try {
      await scheduleDaily(
        identifier,
        {
          title: Strings.notificationWaterTitle,
          body: 'اشرب كوب ماء دلوقتي 💧 التزم بهدفك اليومي.',
        },
        parsed,
        channel
      );
    } catch (error) {
      console.warn(`تعذّر جدولة تذكير المياه ${identifier}.`, error);
    }
  }

  await cancelStale('water|', new Set(desired.keys()));
}

// ── 3) تنبيه القياس اليومي ──

export async function scheduleVitalsReminder(time, enabled) {
  if (Platform.OS === 'web') return;

  if (!enabled) {
    try {
      await Notifications.cancelScheduledNotificationAsync('vitals');
    } catch (error) {
      console.warn('تعذّر إلغاء تنبيه القياس اليومي.', error);
    }
    return;
  }

  const parsed = parseReminderTime(time);
  if (!parsed) return;

  const channel = await ensureReminderChannel();
  try {
    await scheduleDaily(
      'vitals',
      { title: Strings.notificationVitalsTitle, body: Strings.notificationVitalsBody },
      parsed,
      channel
    );
  } catch (error) {
    console.warn('تعذّر جدولة تنبيه القياس اليومي.', error);
  }
}

// ── 4) تذكيرات المواعيد (قبل بيوم وقبل ساعة) ──

export async function scheduleAppointmentReminders(appointments) {
  if (Platform.OS === 'web') return;

  const now = Date.now();
  const channel = await ensureReminderChannel();
  const keep = new Set();

  for (const appt of Array.isArray(appointments) ? appointments : []) {
    if (!appt || appt.is_completed) continue;
    const at = new Date(appt.appointment_at);
    if (Number.isNaN(at.getTime())) continue;

    const doctorName = appt.doctorName ?? appt.doctor_name ?? 'الطبيب';
    const location =
      typeof appt.location === 'string' && appt.location.trim().length > 0
        ? ` في ${appt.location.trim()}`
        : '';

    const reminders = [
      {
        id: `appt|${appt.id}|day`,
        body: `معادك بكرة مع ${doctorName}${location}. جهز أوراقك.`,
        date: new Date(at.getTime() - 24 * 60 * 60 * 1000),
      },
      {
        id: `appt|${appt.id}|hour`,
        body: `معادك مع ${doctorName} بعد ساعة — استعد بدري.`,
        date: new Date(at.getTime() - 60 * 60 * 1000),
      },
    ];

    for (const reminder of reminders) {
      if (reminder.date.getTime() <= now) continue;
      try {
        await scheduleOnce(reminder.id, reminder.body, reminder.date, channel);
        keep.add(reminder.id);
      } catch (error) {
        console.warn(`تعذّر جدولة تذكير الموعد ${reminder.id}.`, error);
      }
    }
  }

  await cancelStale('appt|', keep);
}

// إشعار تجريبي فوري + نطق
export async function showTestNotification(speechText) {
  if (Platform.OS === 'web') return false;
  try {
    const channel = await ensureReminderChannel();
    const speech = typeof speechText === 'string' ? speechText.trim() : '';
    const trigger =
      Platform.OS === 'android' && channel.channelId ? { channelId: channel.channelId } : null;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'إشعار تجريبي من كبسولة',
        body: speech || 'ده اختبار لظهور الإشعار والصوت من كبسولة.',
        data: { kind: 'test', speech },
      },
      trigger,
    });
    return true;
  } catch (error) {
    console.warn('تعذّر إرسال الإشعار التجريبي.', error);
    return false;
  }
}

// ── السماعة + زر «تناولتها» ──

function notificationFromEvent(event) {
  if (!event) return null;
  if (event.request) return event;
  return event.notification || null;
}

function speechFromEvent(event) {
  const notification = notificationFromEvent(event);
  const data = notification?.request?.content?.data;
  if (!data || (data.kind !== 'medication' && data.kind !== 'test')) return '';
  return typeof data.speech === 'string' ? data.speech.trim() : '';
}

const handledTakenKeys = new Set();

// لما المستخدم يدوس «تناولتها» من الإشعار: نسجل الجرعة كمتناولة على طول
async function markDoseTaken(response) {
  const notification = response?.notification || response;
  const data = notification?.request?.content?.data;
  if (!data || data.kind !== 'medication') return;

  const notificationId = notification?.request?.identifier;
  // منع التسجيل مرتين لو نفس الضغطة وصلت من مكانين
  const key = `${notificationId}|${notification?.date || ''}`;
  if (handledTakenKeys.has(key)) return;
  handledTakenKeys.add(key);

  if (notificationId) {
    Notifications.dismissNotificationAsync(notificationId).catch(() => {});
  }
  if (!data.userId || !data.medicationId) return;

  // موعد الجرعة = يوم وصول الإشعار + الساعة والدقيقة بتاعته
  const rawDate = Number(notification?.date);
  const delivered = new Date(Number.isFinite(rawDate) && rawDate > 0 ? rawDate : Date.now());
  const scheduledAt = new Date(
    delivered.getFullYear(),
    delivered.getMonth(),
    delivered.getDate(),
    Number(data.hour) || 0,
    Number(data.minute) || 0
  );

  try {
    await doseService.recordDose(data.userId, data.medicationId, scheduledAt, 'taken');
    if (Platform.OS === 'android') {
      ToastAndroid.show('تم تسجيل الجرعة ✓', ToastAndroid.SHORT);
    }
  } catch (error) {
    console.warn('تعذّر تسجيل الجرعة من الإشعار.', error);
    if (Platform.OS === 'android') {
      ToastAndroid.show('تعذّر تسجيل الجرعة', ToastAndroid.SHORT);
    }
  }
}

export function listenForReminders() {
  if (Platform.OS === 'web') return () => {};

  let lastSpokenText = '';
  let lastSpokenAt = 0;

  const speakFromEvent = (event) => {
    const text = speechFromEvent(event);
    if (!text) return;
    // منع تكرار نفس الكلام لو نفس الإشعار وصل مرتين
    const now = Date.now();
    if (text === lastSpokenText && now - lastSpokenAt < 5000) return;
    lastSpokenText = text;
    lastSpokenAt = now;
    speak(text);
  };

  const onResponse = (event) => {
    if (!event) return;
    if (event.actionIdentifier === TAKEN_ACTION) {
      markDoseTaken(event);
      return;
    }
    speakFromEvent(event);
  };

  const received = Notifications.addNotificationReceivedListener(speakFromEvent);
  const response = Notifications.addNotificationResponseReceivedListener(onResponse);

  // لو التطبيق اتفتح من الضغط على إشعار وهو مقفول
  try {
    const lastResponse = Notifications.getLastNotificationResponse?.();
    if (lastResponse) {
      onResponse(lastResponse);
      Notifications.clearLastNotificationResponse?.();
    }
  } catch (error) {
    console.warn('تعذّر قراءة آخر إشعار مفتوح.', error);
  }

  return function cleanup() {
    received.remove();
    response.remove();
  };
}

// إعادة جدولة كل التذكيرات — مرة واحدة كل دقيقة كحد أقصى إلا لو force
export async function rescheduleAllReminders({
  userId,
  fullName,
  settings,
  medications,
  schedules,
  appointments,
  force = false,
} = {}) {
  if (Platform.OS === 'web' || !userId || !settings) return;

  const now = Date.now();
  if (!force && now - lastFullRescheduleAt < 60 * 1000) return;
  lastFullRescheduleAt = now;

  await ensureReminderChannel();

  const tasks = [
    scheduleMedicationReminders(
      userId,
      fullName || '',
      medications || [],
      schedules || [],
      !!settings.medication_notifications_enabled
    ),
    scheduleWaterReminders(settings.water_reminder_times || [], !!settings.water_notifications_enabled),
    scheduleVitalsReminder(settings.vitals_reminder_time, !!settings.vitals_reminder_enabled),
  ];

  if (Array.isArray(appointments)) tasks.push(scheduleAppointmentReminders(appointments));

  await Promise.allSettled(tasks);
}
