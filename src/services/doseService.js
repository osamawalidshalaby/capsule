// ═══════════════════════════════════════════════════════════
// خدمة سجل الجرعات — جدول medication_logs
//
// منقولة من lib/services/dose_service.dart في فلاتر.
// تسجيل جرعة = إضافة صف (أو تحديثه لو موجود). القاعدة فيها
// قيد فريد unique(medication_id, scheduled_at) فبنستخدم
// upsert: «ضيف لو مش موجود، حدّث لو موجود».
// ═══════════════════════════════════════════════════════════

import { supabase } from '../lib/supabase';

// سجلات فترة زمنية (النهاردة أو آخر أسبوع لشاشة السجل)
// start و end أيام — بنحولهم لحدود من أول الليل لآخر الليل
export async function fetchLogsBetween(start, end) {
  const rangeStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const rangeEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1);
  const { data, error } = await supabase
    .from('medication_logs')
    .select()
    .gte('scheduled_at', rangeStart.toISOString())
    .lt('scheduled_at', rangeEnd.toISOString())
    .order('scheduled_at', { ascending: false });
  if (error) throw error;
  return data;
}

// سجلات يوم معين (النهاردة غالباً)
export function fetchLogsForDay(day) {
  return fetchLogsBetween(day, day);
}

// تسجيل جرعة كمتناولة ('taken') أو متخطاة ('skipped')
// scheduledAt هو الموعد المقصود للجرعة نفسه — مش وقت الضغط على الزرار
export async function recordDose(userId, medicationId, scheduledAt, status) {
  const { data, error } = await supabase
    .from('medication_logs')
    .upsert(
      {
        user_id: userId,
        medication_id: medicationId,
        scheduled_at: scheduledAt.toISOString(),
        status,
      },
      // بنحدد القيد الفريد عشان القاعدة تعرف تُحدّث الصف الموجود
      { onConflict: 'medication_id,scheduled_at' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}
