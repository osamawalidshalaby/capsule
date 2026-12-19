// ═══════════════════════════════════════════════════════════
// ثيم كبسولة — الألوان والمسافات والخطوط
//
// القيم دي منقولة حرفياً من ملفات الثيم في نسخة فلاتر:
//   lib/core/theme/app_colors.dart + app_spacing.dart + app_text_styles.dart
//
// القاعدة: أي لون أو مسافة جديدة تتكتب هنا الأول —
// عشان الشاشات كلها تطلع بنفس الإيقاع.
// ═══════════════════════════════════════════════════════════

// ── الألوان الأساسية (التطبيق Light mode فقط) ──
export const Colors = {
  primary: '#287D78',      // أخضر بترولي هادئ — الأزرار والعناصر النشطة
  primaryDark: '#1D5F5B',  // درجة أغمق للضغط والتباين
  primaryLight: '#E5F3F0', // خلفية العناصر المحددة

  // ── الألوان المحايدة ──
  background: '#FAF8F3',   // ورق الدفتر
  surface: '#FFFFFF',      // البطاقات والنوافذ
  textPrimary: '#243431',  // النصوص الأساسية
  textSecondary: '#53655F',// النصوص الثانوية والشرح
  border: '#D7DED6',       // الحدود والفواصل الخفيفة
  neutralLight: '#EFF1EE', // صندوق ملخص رمادي-أخضر

  // ── ألوان المعاني ──
  success: '#286642',      // تأكيد إنجاز مهمة
  successLight: '#E9F4EE', // خلفية شارة «تم تناولها»
  warning: '#805318',      // تنبيه غير حرج (جرعة متأخرة)
  warningLight: '#F7F0E2', // خلفية شارة «متأخرة / تم تخطيها»
  danger: '#A5383B',       // أخطاء وإجراءات خطرة (حذف)
  dangerLight: '#F9E9E9',  // خلفية شارة «فائتة»

  // ── ألوان المياه (مخصصة لتتبع الماء فقط) ──
  water: '#226783',        // حبر سجل المياه
  waterLight: '#E8F2FA',   // خلفية عناصر الماء

  // ── مساعدات بصرية ──
  overlay: 'rgba(18, 32, 30, 0.48)', // خلفية النوافذ المنبثقة
  borderSoft: '#E4E9E3',             // حدود أفتح للبطاقات
  placeholder: '#8A9893',            // نص الـ placeholder داخل الحقول
  surfaceMuted: '#FBFBF8',           // خلفية بطاقة غير نشطة
};

// ── الظلال — بطاقات مرتفعة بلطف بدل الحدود الثقيلة ──
export const Shadows = {
  card: {
    shadowColor: '#16302C',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#16302C',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
};

// ── المسافات (شبكة 8 نقاط) ──
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,

  // استدارات الحواف — 16 للبطاقات و 12 للأزرار والحقول
  radiusSm: 8,
  radiusMd: 12,
  radiusLg: 16,
  radiusFull: 999, // استدارة كاملة (شرائح وأشرطة)

  // أقل مساحة ضغط مقبولة — أقل من كده صعب على كبار السن
  touchMin: 48,
};

// ── خط Cairo — بنسجل كل وزن باسمه في الـ layout الرئيسي ──
export const Fonts = {
  regular: 'Cairo',
  semiBold: 'Cairo-SemiBold',
  bold: 'Cairo-Bold',
  extraBold: 'Cairo-ExtraBold',
};

// ── أنماط النصوص (الأحجام أكبر من المعتاد — التطبيق لكبار السن) ──
// writingDirection: 'rtl' — عشان الحروف العربية تترتب صح على أندرويد
const rtlText = { writingDirection: 'rtl' };

export const TextStyles = {
  // عنوان الشاشة الرئيسي
  screenTitle: {
    fontSize: 28,
    fontFamily: Fonts.extraBold,
    color: Colors.textPrimary,
    ...rtlText,
  },
  // عنوان قسم داخل الشاشة
  heading: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
    ...rtlText,
  },
  // عنوان داخل بطاقة
  cardTitle: {
    fontSize: 17,
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
    ...rtlText,
  },
  // نص أساسي
  body: {
    fontSize: 16,
    fontFamily: Fonts.regular,
    color: Colors.textPrimary,
    ...rtlText,
  },
  // نص شرح ثانوي
  bodySecondary: {
    fontSize: 14,
    fontFamily: Fonts.regular,
    color: Colors.textSecondary,
    ...rtlText,
  },
  // تفاصيل صغيرة (توقيت، تاريخ)
  small: {
    fontSize: 13,
    fontFamily: Fonts.regular,
    color: Colors.textSecondary,
    ...rtlText,
  },
  // نص الزر — كبير وواضح
  button: {
    fontSize: 17,
    fontFamily: Fonts.bold,
    color: '#FFFFFF',
    ...rtlText,
  },
  // شريحة حالة الجرعة
  badge: {
    fontSize: 13,
    fontFamily: Fonts.bold,
    ...rtlText,
  },
};
