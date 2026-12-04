// ═══════════════════════════════════════════════════════════
// خدمة مواعيد الدكاترة — جدول appointments
//
// منقولة من lib/services/appointment_service.dart في فلاتر.
// تسجيل مواعيد الكشف + تذكير قبلها بيوم وساعة (شوف src/reminders.js).
// ═══════════════════════════════════════════════════════════

import { supabase } from '../lib/supabase';

// كل المواعيد — الأقرب أولاً، والمكتملة في الآخر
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
