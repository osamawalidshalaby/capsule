// ═══════════════════════════════════════════════════════════
// خدمة المياه — جدول water_logs
//
// منقولة من lib/services/water_service.dart في فلاتر.
// وفيه كمان الـ Realtime: الاستماع المباشر لجدول الأكواب —
// أي إضافة من أي جهاز بتوصل فوراً للشاشة المفتوحة.
// ═══════════════════════════════════════════════════════════

import { supabase } from '../lib/supabase';

// أكواب فترة زمنية (النهاردة أو آخر أسبوع لشاشة السجل)
export async function fetchLogsBetween(start, end) {
  const rangeStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const rangeEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1);
  const { data, error } = await supabase
    .from('water_logs')
    .select()
    .gte('logged_at', rangeStart.toISOString())
    .lt('logged_at', rangeEnd.toISOString())
    .order('logged_at', { ascending: false });
  if (error) throw error;
  return data;
}

// أكواب النهاردة فقط
export function fetchTodayLogs() {
  const now = new Date();
  return fetchLogsBetween(now, now);
}

// إضافة كوب ماء جديد
export async function addLog(userId, amountMl) {
  const { data, error } = await supabase
    .from('water_logs')
    .insert({ user_id: userId, amount_ml: amountMl })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// حذف تسجيل كوب بالغلط
export async function deleteLog(logId) {
  const { error } = await supabase.from('water_logs').delete().eq('id', logId);
  if (error) throw error;
}

// ⚡ الاستماع الحي لأكواب المستخدم — لازم الجدول يكون مضاف
// لـ publication الـ Realtime (شوف ملف migration 0003)
// بيرجع دالة الإلغاء — الشاشة بتستدعيها عند الخروج من الصفحة
export function subscribeToWaterChanges(userId, onChange) {
  const channel = supabase
    .channel('water_logs_live')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'water_logs',
        filter: `user_id=eq.${userId}`,
      },
      () => onChange()
    )
    .subscribe();

  return function unsubscribe() {
    supabase.removeChannel(channel);
  };
}
