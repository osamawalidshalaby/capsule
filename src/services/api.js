// كل التعامل مع قاعدة البيانات (Supabase) في ملف واحد — مقسّم حسب الجدول
import { supabase } from '../lib/supabase';

// ── المصادقة والدخول ──
export async function signUp(email, password, fullName, chronicConditions) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        chronic_conditions: chronicConditions,
      },
    },
  });
  if (error) throw error;
  if (data.session) return 'signedIn';
  if (data.user) return 'confirmationRequired';
  throw new Error('Signup returned neither a session nor a user');
}

// تسجيل دخول ببريد وكلمة مرور
export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

// تسجيل الخروج
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// قراءة الملف الشخصي من جدول profiles (الاسم والأمراض المزمنة)
export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select()
    .eq('id', userId)
    .maybeSingle(); // maybeSingle: صف واحد أو null بدون خطأ لو فاضي
  if (error) throw error;
  return data;
}

// تحديث الأمراض المزمنة — من شاشة الإعدادات بعد التسجيل
export async function updateConditions(userId, conditions) {
  const { error } = await supabase
    .from('profiles')
    .update({ chronic_conditions: conditions })
    .eq('id', userId);
  if (error) throw error;
}

// ── مواعيد الدكاترة ──
export async function fetchAppointments() {
  const { data, error } = await supabase
    .from('appointments')
    .select()
    .order('appointment_at', { ascending: true });
  if (error) throw error;
  return data;
}

// إضافة موعد جديد
export async function addAppointment(userId, appointment) {
  const { data, error } = await supabase
    .from('appointments')
    .insert({
      user_id: userId,
      doctor_name: appointment.doctor_name,
      specialty: appointment.specialty,
      location: appointment.location,
      notes: appointment.notes,
      appointment_at: appointment.appointment_at,
      is_completed: appointment.is_completed,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// تعديل بيانات موعد
export async function updateAppointment(appointment) {
  const { error } = await supabase
    .from('appointments')
    .update({
      doctor_name: appointment.doctor_name,
      specialty: appointment.specialty,
      location: appointment.location,
      notes: appointment.notes,
      appointment_at: appointment.appointment_at,
      is_completed: appointment.is_completed,
    })
    .eq('id', appointment.id);
  if (error) throw error;
}

// تعليم الموعد إنه اتخلص (بعد الكشف)
export async function setCompleted(appointmentId, isCompleted) {
  const { error } = await supabase
    .from('appointments')
    .update({ is_completed: isCompleted })
    .eq('id', appointmentId);
  if (error) throw error;
}

// حذف موعد
export async function deleteAppointment(appointmentId) {
  const { error } = await supabase
    .from('appointments')
    .delete()
    .eq('id', appointmentId);
  if (error) throw error;
}

// ── سجل الجرعات ──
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

// ── الأدوية والمواعيد ──
export async function fetchMedications() {
  const { data, error } = await supabase
    .from('medications')
    .select()
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

// كل مواعيد الجرعات الخاصة بأدوية المستخدم
// (استعلام واحد للكل — أبسط وأسرع من استعلام لكل دواء)
export async function fetchSchedules() {
  const { data, error } = await supabase
    .from('medication_schedules')
    .select();
  if (error) throw error;
  return data;
}

// إضافة دواء جديد + مواعيده في نفس الوقت
// times: قائمة أوقات نصية "08:30"
export async function addMedication(userId, medication, times) {
  // 1) نضيف الدواء ونعيد الصف كامل عشان ناخد الـ id المولّد من القاعدة
  const { data: savedMed, error } = await supabase
    .from('medications')
    .insert({
      user_id: userId,
      name: medication.name,
      dosage: medication.dosage,
      notes: medication.notes,
      is_active: medication.is_active,
    })
    .select()
    .single();
  if (error) throw error;

  // 2) نضيف مواعيده (لو المستخدم حدد أوقات أصلاً)
  await insertSchedules(savedMed.id, times);
  return savedMed;
}

// تعديل دواء قائم: نحدث بياناته ونستبدل مواعيده بالكامل
// (الحذف ثم الإضافة أبسط من مقارنة الصفوف صف بصف)
export async function updateMedication(medication, times) {
  const { error } = await supabase
    .from('medications')
    .update({
      name: medication.name,
      dosage: medication.dosage,
      notes: medication.notes,
      is_active: medication.is_active,
    })
    .eq('id', medication.id);
  if (error) throw error;

  // نحذف المواعيد القديمة ونحط الجديدة
  await supabase
    .from('medication_schedules')
    .delete()
    .eq('medication_id', medication.id);
  await insertSchedules(medication.id, times);
}

// إضافة صفوف المواعيد — دالة داخلية مشتركة
async function insertSchedules(medicationId, times) {
  if (!times || times.length === 0) return;
  // التكرار اليومي [1..7] افتراضياً — يعني كل أيام الأسبوع
  const rows = times.map((time) => ({
    medication_id: medicationId,
    reminder_time: time,
    repeat_days: [1, 2, 3, 4, 5, 6, 7],
    is_enabled: true,
  }));
  const { error } = await supabase.from('medication_schedules').insert(rows);
  if (error) throw error;
}

// تشغيل/إيقاف تذكير دواء (من الـ Switch في كارت الدواء)
export async function setActive(medicationId, isActive) {
  const { error } = await supabase
    .from('medications')
    .update({ is_active: isActive })
    .eq('id', medicationId);
  if (error) throw error;
}

// حذف دواء نهائياً — مواعيده بتنمسح تلقائياً (on delete cascade في القاعدة)
export async function deleteMedication(medicationId) {
  const { error } = await supabase
    .from('medications')
    .delete()
    .eq('id', medicationId);
  if (error) throw error;
}

// ── إعدادات المستخدم ──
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

// ── القياسات الصحية ──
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

// ── المياه ──
export async function fetchWaterLogsBetween(start, end) {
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
  return fetchWaterLogsBetween(now, now);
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

// ── تجميع الدوال في كائنات باسم كل خدمة (نفس أسماء الشاشات القديمة) ──
export const authService = { signUp, signIn, signOut, fetchProfile, updateConditions };
export const appointmentService = {
  fetchAppointments,
  addAppointment,
  updateAppointment,
  setCompleted,
  deleteAppointment,
};
export const doseService = { fetchLogsBetween, fetchLogsForDay, recordDose };
export const medicationService = {
  fetchMedications,
  fetchSchedules,
  addMedication,
  updateMedication,
  setActive,
  deleteMedication,
};
export const settingsService = {
  DEFAULT_SETTINGS,
  fetchSettings,
  updateWaterGoal,
  setMedicationNotifications,
  setWaterNotifications,
  updateWaterTimes,
  setVitalsReminder,
  updateVitalsReminderTime,
};
export const vitalService = { fetchBetween, fetchRecent, addMeasurement, deleteMeasurement };
export const waterService = {
  fetchLogsBetween: fetchWaterLogsBetween,
  fetchTodayLogs,
  addLog,
  deleteLog,
  subscribeToWaterChanges,
};
