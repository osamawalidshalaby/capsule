// ═══════════════════════════════════════════════════════════
// خدمة الأدوية — CRUD على جدولي medications و medication_schedules
//
// منقولة من lib/services/medication_service.dart في فلاتر.
// ملاحظة مهمة: الـ RLS في قاعدة البيانات بيضمن إن أي استعلام
// هنا بيشوف بيانات المستخدم الحالي فقط — فمش محتاجين نفتر
// user_id في القراءة، والقاعدة بترفض لو حد حاول يلعب.
// ═══════════════════════════════════════════════════════════

import { supabase } from '../lib/supabase';

// كل أدوية المستخدم (المفعلة والمتوقفة) — الأحدث أولاً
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
