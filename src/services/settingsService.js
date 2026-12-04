// ═══════════════════════════════════════════════════════════
// خدمة إعدادات المستخدم — جدول user_settings
//
// منقولة من lib/services/settings_service.dart في فلاتر.
// الصف بيتولد تلقائياً عند التسجيل بـ Trigger في القاعدة —
// لكن لو المستخدم قديم أو الـ Trigger متأخر بنكتب الصف يدوي.
// ═══════════════════════════════════════════════════════════

import { supabase } from '../lib/supabase';

// الإعدادات الافتراضية — نفس قيم القاعدة في migrations
export const DEFAULT_SETTINGS = {
  daily_water_goal_ml: 2000,
  medication_notifications_enabled: true,
  water_notifications_enabled: true,
  water_reminder_times: [],
  vitals_reminder_enabled: true,
  vitals_reminder_time: '08:00',
};

// قراءة إعدادات المستخدم، ولو مفيش صف نرجّع الإعدادات الافتراضية
export async function fetchSettings(userId) {
  const { data: row, error } = await supabase
    .from('user_settings')
    .select()
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;

  if (!row) {
    // نضمن وجود صف — عشان التحديثات اللاحقة تنجح
    await supabase.from('user_settings').insert({ user_id: userId });
    return { ...DEFAULT_SETTINGS, user_id: userId };
  }
  return row;
}

// تحديث هدف المياه اليومي
export async function updateWaterGoal(userId, goalMl) {
  const { error } = await supabase
    .from('user_settings')
    .update({ daily_water_goal_ml: goalMl })
    .eq('user_id', userId);
  if (error) throw error;
}

// تشغيل/إيقاف تذكير الأدوية
export async function setMedicationNotifications(userId, enabled) {
  const { error } = await supabase
    .from('user_settings')
    .update({ medication_notifications_enabled: enabled })
    .eq('user_id', userId);
  if (error) throw error;
}

// تشغيل/إيقاف تذكير المياه
export async function setWaterNotifications(userId, enabled) {
  const { error } = await supabase
    .from('user_settings')
    .update({ water_notifications_enabled: enabled })
    .eq('user_id', userId);
  if (error) throw error;
}

// حفظ أوقات تذكير المياه الجديدة
export async function updateWaterTimes(userId, times) {
  const { error } = await supabase
    .from('user_settings')
    .update({ water_reminder_times: times })
    .eq('user_id', userId);
  if (error) throw error;
}

// تشغيل/إيقاف تنبيه القياس اليومي
export async function setVitalsReminder(userId, enabled) {
  const { error } = await supabase
    .from('user_settings')
    .update({ vitals_reminder_enabled: enabled })
    .eq('user_id', userId);
  if (error) throw error;
}

// حفظ وقت تنبيه القياس اليومي (نص 24 ساعة زي "08:00")
export async function updateVitalsReminderTime(userId, time) {
  const { error } = await supabase
    .from('user_settings')
    .update({ vitals_reminder_time: time })
    .eq('user_id', userId);
  if (error) throw error;
}
