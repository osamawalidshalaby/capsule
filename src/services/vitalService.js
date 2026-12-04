// ═══════════════════════════════════════════════════════════
// خدمة القياسات الصحية — جدول vital_measurements
//
// منقولة من lib/services/vital_service.dart في فلاتر.
// جدول واحد للأنواع الثلاثة بعمود type:
//   'bp'    → systolic + diastolic (الانقباضي والانبساطي)
//   'sugar' → value + context ('fasting' صايم | 'random' عشوائي)
//   'pulse' → value
// ═══════════════════════════════════════════════════════════

import { supabase } from '../lib/supabase';

// قراءات فترة زمنية (آخر أسبوع لشاشة السجل مثلاً) — الأحدث أولاً
export async function fetchBetween(start, end) {
  const rangeStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const rangeEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1);
  const { data, error } = await supabase
    .from('vital_measurements')
    .select()
    .gte('measured_at', rangeStart.toISOString())
    .lt('measured_at', rangeEnd.toISOString())
    .order('measured_at', { ascending: false });
  if (error) throw error;
  return data;
}

// آخر [days] يوم — لشاشة «صحتي»
export function fetchRecent(days = 30) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
  return fetchBetween(start, now);
}

// حفظ قراءة جديدة — والجدول بيرجع الصف بالمعرف الجديد
// measurement: { type, systolic, diastolic, value, context, note, measuredAt }
export async function addMeasurement(userId, measurement) {
  const { data, error } = await supabase
    .from('vital_measurements')
    .insert({
      user_id: userId,
      type: measurement.type,
      systolic: measurement.systolic,
      diastolic: measurement.diastolic,
      value: measurement.value,
      context: measurement.context,
      note: measurement.note,
      measured_at: measurement.measuredAt.toISOString(),
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// حذف قراءة اتسجلت بالغلط
export async function deleteMeasurement(measurementId) {
  const { error } = await supabase
    .from('vital_measurements')
    .delete()
    .eq('id', measurementId);
  if (error) throw error;
}
