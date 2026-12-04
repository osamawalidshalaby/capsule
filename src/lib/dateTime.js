// ═══════════════════════════════════════════════════════════
// أدوات التواريخ والأوقات + تحويل الأخطاء لرسائل عربية
//
// منقولة من lib/core/utils/date_time_helper.dart في فلاتر.
// هنا بنستخدم Intl المدمجة في JavaScript نفسها — من غير أي مكتبة.
// ═══════════════════════════════════════════════════════════

import { Strings } from './strings';

// ── أدوات الوقت البسيطة ──

// هل التاريخان نفس اليوم؟ (نقارن السنة/الشهر/اليوم فقط بدون الساعة)
export function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// تحويل نص وقت «08:30» إلى الساعات والدقايق
// (نصوص الأوقات مخزنة في Supabase بصيغة 24 ساعة)
export function parseTime(hhmm) {
  const parts = hhmm.split(':');
  return { hour: parseInt(parts[0], 10), minute: parseInt(parts[1], 10) };
}

// نبني تاريخ النهاردة بساعة معينة — بنستخدمه لوقت كل جرعة
export function timeOn(day, hour, minute) {
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    hour,
    minute
  );
}

// تحويل Date لنص "HH:MM" — بنستخدمه مع منتقي الوقت والساعة
export function toHHMM(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

// ── التنسيق العربي (Intl مدمجة في JavaScript) ──

// تنسيق التاريخ بالعربي — مثال: ٢٨ أكتوبر ٢٠٢٦
export function formatArabicDate(date) {
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

// تنسيق التاريخ القصير — مثال: ٢٨ أكتوبر
export function formatShortDate(date) {
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'long',
  }).format(date);
}

// تنسيق اسم اليوم — مثال: الاثنين
export function formatWeekday(date) {
  return new Intl.DateTimeFormat('ar-EG', { weekday: 'long' }).format(date);
}

// تحويل نص «08:30» لوقت مألوف — مثال: 8:30 ص
export function formatTime12h(hhmm) {
  const t = parseTime(hhmm);
  const dt = timeOn(new Date(2000, 0, 1), t.hour, t.minute);
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(dt);
}

// عرض وقت مطلق (تاريخ + ساعة) — مثال: 8:30 ص
export function formatDateTimeTime(dt) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(dt);
}

// رقم بالأرقام العربية الهندية — مثال: ١٢٠
export function formatArabicNumber(number) {
  return new Intl.NumberFormat('ar-EG').format(number);
}

// ═══════════════════════════════════════════════════════════
// تحويل أخطاء Supabase لرسالة عربية مفهومة لكبار السن
// (بدل رسائل تقنية إنجليزية)
// ═══════════════════════════════════════════════════════════
export function friendlyError(error) {
  // أكواد أخطاء المصادقة في supabase-js
  const code = error && error.code;
  if (code === 'invalid_credentials') return Strings.errorLoginWrong;
  if (code === 'user_already_exists' || code === 'email_exists')
    return Strings.errorEmailExists;
  if (code === 'weak_password') return Strings.errorWeakPassword;
  if (code === 'validation_failed' || code === 'email_address_invalid')
    return Strings.errorInvalidEmail;
  if (code === 'email_not_confirmed') return Strings.confirmSignupEmail;

  // لو الكود مش معروف بنجرب نص الخطأ نفسه
  const message = String(error && error.message ? error.message : error).toLowerCase();
  if (message.includes('invalid login credentials')) return Strings.errorLoginWrong;
  if (message.includes('already registered') || message.includes('already exists'))
    return Strings.errorEmailExists;
  if (message.includes('password')) return Strings.errorWeakPassword;
  if (message.includes('invalid email') || message.includes('unable to validate email'))
    return Strings.errorInvalidEmail;
  if (
    message.includes('fetch') ||
    message.includes('network') ||
    message.includes('connection')
  )
    return Strings.errorNetwork;
  return Strings.errorGeneric;
}
