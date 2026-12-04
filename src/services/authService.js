// ═══════════════════════════════════════════════════════════
// خدمة المصادقة — كل الكلام مع Supabase Auth من هنا
//
// منقولة من lib/services/auth_service.dart في فلاتر (بدون وضع التجربة).
// قاعدة المعمارية: الشاشات **لا تتكلم مع Supabase مباشرة** —
// كل النداءات بتمر من الـ services.
// ═══════════════════════════════════════════════════════════

import { supabase } from '../lib/supabase';

// إنشاء حساب جديد — الاسم والأمراض المزمنة بيتبعثوا في user metadata
// والـ Trigger في القاعدة بيسجلهم تلقائياً في جدول profiles
// (شوف migration 0004). بترجع 'signedIn' أو 'confirmationRequired'
// لو Supabase قال إن المستخدم لازم يأكد البريد الأول.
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
