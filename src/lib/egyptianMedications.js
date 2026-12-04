// ═══════════════════════════════════════════════════════════
// قايمة الأدوية المصرية الشائعة للأمراض المزمنة الثلاثة
//
// بيانات ثابتة جوه التطبيق — بنستخدمها في الإكمال التلقائي:
// المستخدم يكتب أول حرف من اسم الدوا والتطبيق يكمّل باسم
// دواء حقيقي منتشر في السوق المصري.
//
// منقولة حرفياً من lib/core/data/egyptian_medications.dart في فلاتر.
// ═══════════════════════════════════════════════════════════

// name = الاسم التجاري زي ما بيتكتب على العلبة
// genericName = المادة الفعالة — بنعرضها صغيرة تحت الاسم
// commonDose = الجرعة الشائعة — بتتعبّى في حقل الجرعة لو المستخدم سباه فاضي
// conditions = الأمراض اللي الدوا لهم ('bp' | 'sugar' | 'heart')
export const egyptianMedications = [
  // ── ضغط الدم ──
  { name: 'كونكور 5mg', genericName: 'بيسوبرولول', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },
  { name: 'كونكور 2.5mg', genericName: 'بيسوبرولول', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },
  { name: 'أملور 5mg', genericName: 'أملوديبين', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'أملور 10mg', genericName: 'أملوديبين', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'تينورمين 50mg', genericName: 'أتينولول', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },
  { name: 'كابوتين 25mg', genericName: 'كابتوبريل', commonDose: 'قرص قبل الأكل مرتين يومياً', conditions: ['bp'] },
  { name: 'زستريل 10mg', genericName: 'ليزينوبريل', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'ديوفان 160mg', genericName: 'فالسارتان', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'مايكارد 40mg', genericName: 'تلميسارتان', commonDose: 'قرص يومياً', conditions: ['bp'] },
  { name: 'نيفاتون 10mg', genericName: 'نيفيديبين', commonDose: 'قرص مرتين يومياً', conditions: ['bp'] },
  { name: 'لازيك 40mg', genericName: 'فوروسيميد — مدر للبول', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },
  { name: 'ألداكتون 25mg', genericName: 'سبيرونولاكتون', commonDose: 'قرص صباحاً', conditions: ['bp', 'heart'] },

  // ── السكري ──
  { name: 'جلوكوفاج 500mg', genericName: 'ميتفورمين', commonDose: 'قرص مع الأكل', conditions: ['sugar'] },
  { name: 'جلوكوفاج 850mg', genericName: 'ميتفورمين', commonDose: 'قرص مع الأكل', conditions: ['sugar'] },
  { name: 'جلوكوفاج 1000mg', genericName: 'ميتفورمين', commonDose: 'قرص مع الأكل', conditions: ['sugar'] },
  { name: 'أماريل 1mg', genericName: 'جليميبيريد', commonDose: 'قرص قبل الأكل', conditions: ['sugar'] },
  { name: 'أماريل 2mg', genericName: 'جليميبيريد', commonDose: 'قرص قبل الأكل', conditions: ['sugar'] },
  { name: 'أماريل 3mg', genericName: 'جليميبيريد', commonDose: 'قرص قبل الأكل', conditions: ['sugar'] },
  { name: 'جلوكوفانس 5/500', genericName: 'ميتفورمين + جليميبيريد', commonDose: 'قرص مع الأكل', conditions: ['sugar'] },
  { name: 'داونيل 5mg', genericName: 'جليبينكلاميد', commonDose: 'قرص قبل الأكل', conditions: ['sugar'] },
  { name: 'جانيوفيا 50mg', genericName: 'سيتاجليبتين', commonDose: 'قرص يومياً', conditions: ['sugar'] },
  { name: 'ميكستارد 30/100', genericName: 'إنسولين بشري مختلط', commonDose: 'إبرة قبل الأكل حسب تعليمات الدكتور', conditions: ['sugar'] },
  { name: 'لانتوس سولوستار', genericName: 'إنسولين جلارجين طويل المفعول', commonDose: 'إبرة مرة يومياً بنفس الوقت', conditions: ['sugar'] },
  { name: 'نوفورابيد فليكس بين', genericName: 'إنسولين أسبارت سريع المفعول', commonDose: 'إبرة قبل الأكل مباشرة', conditions: ['sugar'] },
  { name: 'أوزيمبك 1mg', genericName: 'سيماجلوتيد', commonDose: 'إبرة أسبوعياً بنفس اليوم', conditions: ['sugar'] },

  // ── القلب ──
  { name: 'أسبوكيد 75mg', genericName: 'أسبرين — مسيّل للدم', commonDose: 'قرص بعد الأكل', conditions: ['heart'] },
  { name: 'بلافكس 75mg', genericName: 'كلوبيدوجريل', commonDose: 'قرص يومياً', conditions: ['heart'] },
  { name: 'ليبيتور 20mg', genericName: 'أتورڤاستاتين', commonDose: 'قرص بعد العشا', conditions: ['heart'] },
  { name: 'ليبيتور 40mg', genericName: 'أتورڤاستاتين', commonDose: 'قرص بعد العشا', conditions: ['heart'] },
  { name: 'كريستور 10mg', genericName: 'روسوفاستاتين', commonDose: 'قرص يومياً', conditions: ['heart'] },
  { name: 'نيتروماك 2.6mg', genericName: 'تراي نترات جليسرين', commonDose: 'كبسولة صباحاً — وتحت اللسان وقت ألم الصدر', conditions: ['heart'] },
  { name: 'ديجوكسين 0.25mg', genericName: 'ديجوكسين', commonDose: 'قرص صباحاً', conditions: ['heart'] },
  { name: 'كورديارون 200mg', genericName: 'أميودارون', commonDose: 'حسب تعليمات الدكتور', conditions: ['heart'] },
  { name: 'إكساريلتو 20mg', genericName: 'ريفاروكسابان — مضاد تجلط', commonDose: 'قرص مع العشا', conditions: ['heart'] },
  { name: 'وارفارين 5mg', genericName: 'وارفارين — مضاد تجلط', commonDose: 'قرص بعد العشا حسب تحليل السيولة', conditions: ['heart'] },
];

// أقصى عدد اقتراحات بنعرضها في القايمة — عشان تفضل واضحة وكبيرة
const MAX_SUGGESTIONS = 8;

// توحيد الحروف العربية قبل المقارنة عشان البحث يلاقي كل الاشكال:
// أ إ آ ← ا | ة ← ه | ى ← ي | وإزالة التشكيل
export function normalizeArabic(text) {
  return text
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/أ/g, 'ا')
    .replace(/إ/g, 'ا')
    .replace(/آ/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
}

// الأدوية المناسبة لأمراض المستخدم — بنقفل البحث عليها
export function drugsForConditions(conditions) {
  if (!conditions || conditions.length === 0) return egyptianMedications;
  return egyptianMedications.filter((drug) =>
    drug.conditions.some((c) => conditions.includes(c))
  );
}

// البحث بالاسم التجاري أو المادة الفعالة:
// 1) على الحرف الأول بنطابق البداية — فالمستخدم يكتب «ك» يطلع كونكور
// 2) لو مفيش نتيجة للبداية بنطابق الاحتواء في أي مكان في الاسم
export function searchDrugs(rawQuery, conditions) {
  const pool = drugsForConditions(conditions);
  const query = normalizeArabic(rawQuery);
  if (query.length === 0) return pool.slice(0, MAX_SUGGESTIONS);

  const startsWith = pool.filter(
    (drug) =>
      normalizeArabic(drug.name).startsWith(query) ||
      normalizeArabic(drug.genericName).startsWith(query)
  );
  if (startsWith.length > 0) return startsWith.slice(0, MAX_SUGGESTIONS);

  return pool
    .filter(
      (drug) =>
        normalizeArabic(drug.name).includes(query) ||
        normalizeArabic(drug.genericName).includes(query)
    )
    .slice(0, MAX_SUGGESTIONS);
}
