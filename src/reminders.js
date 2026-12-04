// ═══════════════════════════════════════════════════════════
// التذكيرات والصوت — أهم ميزة في كبسولة 🔊
//
// هنا حاجتين:
// 1) جدولة الإشعارات المحلية (expo-notifications):
//    الأدوية بتتسجل على الجهاز نفسه — فالتذكير بيشتغل
//    حتى بدون إنترنت وبدون سيرفر.
// 2) النطق الصوتي بالعربي (expo-speech): لما إشعار دواء
//    يوصل والتطبيق شغال، التطبيق بينطق «يا فلان، ده ميعاد دواء كذا».
//
// ⚠️ فرق مهم عن نسخة فلاتر: هناك النطق كان بيشتغل حتى لو التطبيق
// مقفول لأنه معمول بكود Kotlin أصلي معقد (AlarmManager + TTS).
// هنا النسخة البسيطة: الإشعار بيوصلك عادي في أي وقت، لكن النطق
// بيشتغل لما التطبيق يكون مفتوح أو شغال في الخلفية.
// ═══════════════════════════════════════════════════════════

import { isRunningInExpoGo } from 'expo';
import * as Notifications from 'expo-notifications';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { Strings } from './lib/strings';

// من غير channelId، أندرويد بيستخدم قناة Expo الافتراضية.
let reminderChannel = {};

// ─────────────────────────────────────────────
// التهيئة — بتتنادى مرة واحدة عند فتح التطبيق
// ─────────────────────────────────────────────
export async function initNotifications() {
  if (Platform.OS === 'web') return;

  // شكل الإشعار وهو ظاهر والشاشة مفتوحة: بنر + صوت
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  // Expo Go على أندرويد في SDK 58 بيرفض إنشاء القنوات المخصصة (expo/expo#53907).
  if (Platform.OS === 'android' && !isRunningInExpoGo()) {
    const channel = await Notifications.setNotificationChannelAsync('capsule_reminders', {
      name: 'تذكيرات كبسولة',
      description: 'تذكيرات الأدوية والمياه ومواعيد الدكاترة',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    }).catch((error) => {
      console.warn('تعذّر إنشاء قناة كبسولة. ستُستخدم قناة الإشعارات الافتراضية.', error);
      return null;
    });
    reminderChannel = channel ? { channelId: channel.id } : {};
  }

  await requestPermissions();
}

// طلب صلاحيات الإشعارات من المستخدم (أندرويد 13+)
async function requestPermissions() {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status !== 'granted' && canAskAgain) {
    await Notifications.requestPermissionsAsync();
  }
}

// ─────────────────────────────────────────────
// النطق الصوتي (expo-speech)
// ─────────────────────────────────────────────

// نطق أي نص بالعربي
export function speak(text) {
  Speech.speak(text, { language: 'ar' });
}

// نص النطق لجرعة دواء — نفس صيغة فلاتر بالظبط:
// «يا محمود، ده ميعاد دواء أوجمنتين 1g.»
export function buildSpeechText(fullName, medicationName) {
  const first = fullName.trim().split(/\s+/)[0];
  return (first ? `يا ${first}، ` : '') + `ده ميعاد دواء ${medicationName}.`;
}

// ─────────────────────────────────────────────
// نطاق 1: تذكيرات الأدوية 💊
// ─────────────────────────────────────────────

// جدولة تذكير يومي لكل وقت جرعة من أدوية المستخدم المفعلة.
// بيتنادى بعد كل تعديل في الأدوية أو الإعدادات.
// identifier ثابت لنفس (الدواء + الوقت) — فالجدولة الجديدة
// بتستبدل القديمة تلقائياً من غير تكرار.
export async function scheduleMedicationReminders(
  owner,
  fullName,
  medications,
  schedules,
  enabled
) {
  if (Platform.OS === 'web') return;

  const slots = [];
  if (enabled) {
    for (const med of medications) {
      if (!med.is_active || med.user_id !== owner) continue;
      const speech = buildSpeechText(fullName, med.name.trim());
      for (const schedule of schedules) {
        if (!schedule.is_enabled || schedule.medication_id !== med.id) continue;
        const time = schedule.reminder_time;
        // نفس الوقت لدواين مختلفين = إشعارين مختلفين، فبناخذ مرة لكل (دواء + وقت)
        slots.push({
          identifier: `med|${med.id}|${time}`,
          speech,
          body: med.dosage && med.dosage.trim().length > 0 ? `${speech} ${med.dosage}` : speech,
          time,
        });
      }
    }
  }

  for (const slot of slots) {
    const t = slot.time.split(':');
    await Notifications.scheduleNotificationAsync({
      identifier: slot.identifier,
      content: {
        title: Strings.notificationMedicationTitle,
        body: slot.body,
        // الـ data دي بنستخدمها عشان نعرف إمتى ننطق (شوف listenForReminders)
        data: { kind: 'medication', speech: slot.speech },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: parseInt(t[0], 10),
        minute: parseInt(t[1], 10),
        ...reminderChannel,
      },
    });
  }

  // لو التذكير متوقف نمسح كل تذكيرات الأدوية القديمة
  if (slots.length === 0) {
    await cancelMedicationReminders(medications, schedules);
  }
}

// مسح كل تذكيرات الأدوية المسجلة — بنعرف معرفاتها بنفس الطريقة اللي جدولنا بيها
export async function cancelMedicationReminders(medications, schedules) {
  if (Platform.OS === 'web') return;
  for (const med of medications) {
    for (const schedule of schedules) {
      if (schedule.medication_id !== med.id) continue;
      await Notifications.cancelScheduledNotificationAsync(
        `med|${med.id}|${schedule.reminder_time}`
      );
    }
  }
}

// ─────────────────────────────────────────────
// نطاق 2: تذكيرات المياه 💧
// ─────────────────────────────────────────────

export async function scheduleWaterReminders(times, enabled) {
  if (Platform.OS === 'web') return;
  for (const time of times) {
    if (enabled) {
      const t = time.split(':');
      await Notifications.scheduleNotificationAsync({
        identifier: `water|${time}`,
        content: {
          title: Strings.notificationWaterTitle,
          body: 'اشرب كوب ماء دلوقتي 💧 التزم بهدفك اليومي.',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: parseInt(t[0], 10),
          minute: parseInt(t[1], 10),
          ...reminderChannel,
        },
      });
    } else {
      await Notifications.cancelScheduledNotificationAsync(`water|${time}`);
    }
  }
}

// ─────────────────────────────────────────────
// نطاق 3: تنبيه القياس اليومي 🩺
// ─────────────────────────────────────────────

export async function scheduleVitalsReminder(time, enabled) {
  if (Platform.OS === 'web') return;
  if (enabled) {
    const t = time.split(':');
    await Notifications.scheduleNotificationAsync({
      identifier: 'vitals',
      content: {
        title: Strings.notificationVitalsTitle,
        body: Strings.notificationVitalsBody,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: parseInt(t[0], 10),
        minute: parseInt(t[1], 10),
        ...reminderChannel,
      },
    });
  } else {
    await Notifications.cancelScheduledNotificationAsync('vitals');
  }
}

// ─────────────────────────────────────────────
// نطاق 4: تذكيرات المواعيد 📅
// ─────────────────────────────────────────────

// جدولة تذكير لكل موعد قادم: قبل بيوم وقبل بساعة
export async function scheduleAppointmentReminders(appointments) {
  if (Platform.OS === 'web') return;
  const now = Date.now();

  for (const appt of appointments) {
    if (appt.is_completed) continue;
    const at = new Date(appt.appointment_at);

    // تذكير قبل بيوم — «معادك بكرة مع فلان في مكان الكشف. جهز أوراقك.»
    const dayBefore = new Date(at.getTime() - 24 * 60 * 60 * 1000);
    if (dayBefore.getTime() > now) {
      const location = appt.location && appt.location.length > 0 ? ` في ${appt.location}` : '';
      await scheduleOnce(
        `appt|${appt.id}|day`,
        `معادك بكرة مع ${appt.doctorName ?? appt.doctor_name}${location}. جهز أوراقك.`,
        dayBefore
      );
    } else {
      await Notifications.cancelScheduledNotificationAsync(`appt|${appt.id}|day`);
    }

    // تذكير قبل بساعة — «معادك مع فلان بعد ساعة — استعد بدري.»
    const hourBefore = new Date(at.getTime() - 60 * 60 * 1000);
    if (hourBefore.getTime() > now) {
      await scheduleOnce(
        `appt|${appt.id}|hour`,
        `معادك مع ${appt.doctorName ?? appt.doctor_name} بعد ساعة — استعد بدري.`,
        hourBefore
      );
    } else {
      await Notifications.cancelScheduledNotificationAsync(`appt|${appt.id}|hour`);
    }
  }
}

// جدولة تذكير لمرة واحدة في تاريخ محدد
async function scheduleOnce(identifier, body, date) {
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: Strings.notificationAppointmentTitle,
      body,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      ...reminderChannel,
    },
  });
}

// إشعار تجريبي فوري — مفيد وقت العرض على الدكتور
export async function showTestNotification() {
  if (Platform.OS === 'web') return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'إشعار تجريبي من كبسولة',
      body: 'ده اختبار لظهور الإشعار بس. لتجربة النطق، اختار «جرّب صوت الدواء» من إعدادات كبسولة.',
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, ...reminderChannel },
  });
}

// ─────────────────────────────────────────────
// السماعة — النطق لما إشعار دواء يوصل والتطبيق شغال
// ─────────────────────────────────────────────

// بترجع دالة لإلغاء السماعة — الـ layout الرئيسي بيستخدمها
export function listenForReminders() {
  if (Platform.OS === 'web') return () => {};

  const received = Notifications.addNotificationReceivedListener((notification) => {
    const data = notification.request.content.data;
    if (data && data.kind === 'medication' && data.speech) {
      speak(data.speech);
    }
  });

  // لو المستخدم داس على الإشعار نفسه بننطق برضه
  const response = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;
    if (data && data.kind === 'medication' && data.speech) {
      speak(data.speech);
    }
  });

  return function cleanup() {
    received.remove();
    response.remove();
  };
}
