// ═══════════════════════════════════════════════════════════
// قواعد التحقق من حقول الفورمات
//
// منقولة من lib/core/utils/validators.dart في فلاتر.
// كل دالة بترجع رسالة خطأ عربية، أو null لو الحقل سليم.
// ═══════════════════════════════════════════════════════════

// نص مطلوب — يمنع الفراغ فقط
export function required(value, message = 'الحقل ده مطلوب') {
  if (!value || value.trim().length === 0) return message;
  return null;
}

// بريد إلكتروني صحيح
export function email(value) {
  const v = (value || '').trim();
  if (v.length === 0) return 'اكتب البريد الإلكتروني';
  // تحقق بسيط كافٍ للتطبيق: فيه @ وفيه نقطة بعده
  const at = v.indexOf('@');
  if (at < 1 || !v.includes('.', at) || v.endsWith('.')) {
    return 'اكتب بريد إلكتروني صحيح';
  }
  return null;
}

// كلمة مرور — 6 حروف على الأقل
export function password(value) {
  const v = value || '';
  if (v.length === 0) return 'اكتب كلمة المرور';
  if (v.length < 6) return 'كلمة المرور لازم 6 حروف على الأقل';
  return null;
}

// تحويل نص فيه أرقام عربية (٠-٩) أو إنجليزية (0-9) لعدد صحيح —
// بيتستخدم في حقول القياسات لأن لوحة المفاتيح ممكن تكون بأي نوع
export function parseFlexibleInt(raw) {
  if (!raw) return null;
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const digits = raw
    .trim()
    .split('')
    .map((ch) => {
      const i = arabicDigits.indexOf(ch);
      return i >= 0 ? String(i) : ch;
    })
    .join('');
  return /^[0-9]+$/.test(digits) ? parseInt(digits, 10) : null;
}

// رقم صحيح داخل نطاق محدد — لقياسات الضغط والسكر والنبض
// (نمنع القيم المستحيلة طبياً قبل ما تتحفظ)
export function numberInRange(value, min, max, message) {
  if (!value || value.trim().length === 0) return message;
  const parsed = parseFlexibleInt(value);
  if (parsed === null) return message;
  if (parsed < min || parsed > max) {
    return `اكتب رقم بين ${min} و ${max}`;
  }
  return null;
}
