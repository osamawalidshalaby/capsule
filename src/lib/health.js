// كل ما يخص الصحة: الأمراض المزمنة + النصايح + تقييم القياسات
import { Strings } from './strings';
import { formatArabicNumber } from './utils';

// ── الأمراض المزمنة ──
export const CONDITIONS = [
  { key: 'bp', label: Strings.conditionBp, icon: 'speedometer' },
  { key: 'sugar', label: Strings.conditionSugar, icon: 'water' },
  { key: 'heart', label: Strings.conditionHeart, icon: 'heart' },
];

// نوع القياس اللي بيتابع كل مرض: الضغط → bp، السكري → sugar، القلب → النبض
export const CONDITION_TO_TYPE = { bp: 'bp', sugar: 'sugar', heart: 'pulse' };

// ── النصايح الصحية ──
export const diseaseAdviceCatalog = [
  {
    conditionKey: 'bp',
    title: 'ضغط الدم',
    tips: [
      'خد دوا الضغط في ميعاده يومياً — ومتوقفوش من نفسك حتى لو حسّيت بتحسن.',
      'أقل من الملح: متزودش الملح فوق الأكل، وبعدي عن المخللات والكبدة والوجبات السريعة.',
      'قيس ضغطك مرة يومياً في نفس الميعاد وبعد راحة ٥ دقايق، وسجّله في التطبيق.',
      'امشِ ٣٠ دقيقة يومياً أو خمس أيام في الأسبوع — المشي بيقلل الضغط.',
      'قلل القهوة والشاي المركّز، وبعد عن التدخين تماماً.',
      'نم ٧–٨ ساعات، والتوتر بيرفع الضغط — خد نفس عميق وارتاح.',
      'لو حسّت بصداع شديد أو دوخة أو ضيق في الصدر — قيس ضغطك فوراً واتصل بدكتورك.',
    ],
  },
  {
    conditionKey: 'sugar',
    title: 'السكري',
    tips: [
      'خد دوا السكر أو الإبرة في ميعادها بالظبط، ومتزودش الجرعة من نفسك.',
      'بعد عن السكريات والمشروبات الغازية والعصائر اللي مضاف عليها سكر.',
      'قسّم أكلتك على ٣ وجبات رئيسية وسنَك خفيف بدل وجبة واحدة كبيرة.',
      'اختار النشويات البطيئة: عيش بلدي، شوفان، بقول — وقلل النشا الأبيض.',
      'قيس سكرك صايم الصبح (وعشوائي لو الدكتور طلب)، وسجّل القراءة في التطبيق.',
      'امشِ نص ساعة بعد الأكل — بتساعد السكر ينزل.',
      'خد بالك من علامات الهبوط: خمول وتعرق ورجفة — اتناول حاجة سكرية حالاً وقيس.',
      'داوم على رجليك كل يوم — أي جرح صغير بيبقى خطير مع السكر.',
    ],
  },
  {
    conditionKey: 'heart',
    title: 'القلب',
    tips: [
      'خد أدوية القلب في ميعادها بالظبط ومتوقفهاش من نفسك.',
      'بعد عن الأكل المقلي والدسم، واكتر من الخضار والسمك المشوي.',
      'امشِ على قدك يومياً — ولو حسّت بضيق نفس قف وارتاح.',
      'لو حسّت بألم أو ضغط في الصدر واصل للدراع أو الفك: قعد وارتاح، ولو مستمر روح الطوارئ فوراً.',
      'قلل الملح زي مرضى الضغط — ضغط عالي معناه جهد زايد على القلب.',
      'بعد عن التدخين تماماً — ده أخطر حاجة على الشرايين.',
      'راقب وزنك: زيادة مفاجئة (كيلو ونص في ٣ أيام) ممكن تعني احتباس سوائل — اتصل بدكتورك.',
      'نم على وسادة أعلى شوية لو بتحس بضيق نفس وقت النوم.',
    ],
  },
];

// نصايح عامة بتظهر لكل المستخدمين تحت نصايح مرضهم
export const generalHealthTips = [
  'اشرب مية كفاية على مدار اليوم — إلا لو الدكتور حاطط لك حد للمياه.',
  'نم بدري وكفاية، واصحى بكرة الساعة نفسها.',
  'خد أدويتك كلها في ميعادها — كبسولة بتذكرك، والتزم بالتذكير.',
  'سجّل قراءاتك يومياً عشان الدكتور يشوف الصورة كاملة عند المتابعة.',
];

// النصايح المناسبة لأمراض المستخدم — بنفس ترتيب المفاتيح اللي بعتها
export function adviceForConditions(conditions) {
  return diseaseAdviceCatalog.filter((advice) =>
    (conditions || []).includes(advice.conditionKey)
  );
}

// ── تقييم القياسات ──
export function evaluateBp(systolic, diastolic) {
  if (systolic >= 180 || diastolic >= 110) {
    return {
      level: 'critical',
      headline: Strings.bpCriticalHeadline,
      advice: Strings.bpCriticalAdvice,
      needsDoctorVisit: true,
      isEmergency: true,
    };
  }
  if (systolic >= 140 || diastolic >= 90) {
    return {
      level: 'high',
      headline: Strings.bpHighHeadline,
      advice: Strings.bpHighAdvice,
      needsDoctorVisit: true,
      isEmergency: false,
    };
  }
  if (systolic >= 130 || diastolic >= 85) {
    return {
      level: 'slightlyHigh',
      headline: Strings.bpSlightlyHighHeadline,
      advice: Strings.bpSlightlyHighAdvice,
      needsDoctorVisit: false,
      isEmergency: false,
    };
  }
  if (systolic < 80 || diastolic < 50) {
    return {
      level: 'lowCritical',
      headline: Strings.vitalLowCritical,
      advice: Strings.bpLowAdvice,
      needsDoctorVisit: true,
      isEmergency: true,
    };
  }
  if (systolic < 90 || diastolic < 60) {
    return {
      level: 'low',
      headline: Strings.bpLowHeadline,
      advice: Strings.bpLowAdvice,
      needsDoctorVisit: false,
      isEmergency: false,
    };
  }
  return {
    level: 'normal',
    headline: Strings.bpNormalHeadline,
    advice: Strings.bpNormalAdvice,
    needsDoctorVisit: false,
    isEmergency: false,
  };
}

// ═══════════════ تقييم السكر (mg/dL) ═══════════════
// صايم: واطي جدًا <54 | واطي <70 | طبيعي 70–99 | مرتفع شوية 100–125
//        عالي ≥126 | عالي جدًا ≥250
// عشوائي: واطي <70 | طبيعي 70–139 | عالي 140–199 | عالي جدًا ≥200
export function evaluateSugar(value, context) {
  const v = parseInt(value, 10);

  // الهبوط خطر بنفس الحدود في الحالتين — أقصى شيء أولوية
  if (v < 54) {
    return {
      level: 'lowCritical',
      headline: Strings.sugarLowCriticalHeadline,
      advice: Strings.sugarLowCriticalAdvice,
      needsDoctorVisit: true,
      isEmergency: true,
    };
  }
  if (v < 70) {
    return {
      level: 'low',
      headline: Strings.sugarLowHeadline,
      advice: Strings.sugarLowAdvice,
      needsDoctorVisit: true,
      isEmergency: false,
    };
  }
  if (context === 'fasting') {
    if (v >= 250) {
      return {
        level: 'critical',
        headline: Strings.sugarCriticalHeadline,
        advice: Strings.sugarCriticalAdvice,
        needsDoctorVisit: true,
        isEmergency: false,
      };
    }
    if (v >= 126) {
      return {
        level: 'high',
        headline: Strings.sugarHighHeadline,
        advice: Strings.sugarHighAdvice,
        needsDoctorVisit: true,
        isEmergency: false,
      };
    }
    if (v >= 100) {
      return {
        level: 'slightlyHigh',
        headline: Strings.sugarSlightlyHighHeadline,
        advice: Strings.sugarSlightlyHighAdvice,
        needsDoctorVisit: false,
        isEmergency: false,
      };
    }
  } else {
    if (v >= 200) {
      return {
        level: 'critical',
        headline: Strings.sugarCriticalHeadline,
        advice: Strings.sugarCriticalAdvice,
        needsDoctorVisit: true,
        isEmergency: false,
      };
    }
    if (v >= 140) {
      return {
        level: 'high',
        headline: Strings.sugarHighHeadline,
        advice: Strings.sugarHighAdvice,
        needsDoctorVisit: true,
        isEmergency: false,
      };
    }
  }
  return {
    level: 'normal',
    headline: Strings.sugarNormalHeadline,
    advice: Strings.sugarNormalAdvice,
    needsDoctorVisit: false,
    isEmergency: false,
  };
}

// ═══════════════ تقييم النبض (نبضة/دقيقة) ═══════════════
// واطي جدًا <45 | بطيء 45–59 | طبيعي 60–100 | سريع شوية 101–110
// | سريع 111–130 | سريع جدًا >130
export function evaluatePulse(value) {
  const v = parseInt(value, 10);
  if (v > 130) {
    return {
      level: 'critical',
      headline: Strings.pulseCriticalHeadline,
      advice: Strings.pulseCriticalAdvice,
      needsDoctorVisit: true,
      isEmergency: false,
    };
  }
  if (v > 110) {
    return {
      level: 'high',
      headline: Strings.pulseHighHeadline,
      advice: Strings.pulseHighAdvice,
      needsDoctorVisit: true,
      isEmergency: false,
    };
  }
  if (v > 100) {
    return {
      level: 'slightlyHigh',
      headline: Strings.pulseSlightlyHighHeadline,
      advice: Strings.pulseSlightlyHighAdvice,
      needsDoctorVisit: false,
      isEmergency: false,
    };
  }
  if (v < 45) {
    return {
      level: 'lowCritical',
      headline: Strings.pulseLowCriticalHeadline,
      advice: Strings.pulseLowCriticalAdvice,
      needsDoctorVisit: true,
      isEmergency: true,
    };
  }
  if (v < 60) {
    return {
      level: 'low',
      headline: Strings.pulseLowHeadline,
      advice: Strings.pulseLowAdvice,
      needsDoctorVisit: false,
      isEmergency: false,
    };
  }
  return {
    level: 'normal',
    headline: Strings.pulseNormalHeadline,
    advice: Strings.pulseNormalAdvice,
    needsDoctorVisit: false,
    isEmergency: false,
  };
}

// تقييم أي قياس — بنعرف نوعه ونوجه للتقييم المناسب
// measurement دي صف من جدول vital_measurements زي ما هو من Supabase
export function evaluateVital(measurement) {
  if (measurement.type === 'bp') {
    return evaluateBp(measurement.systolic || 0, measurement.diastolic || 0);
  }
  if (measurement.type === 'sugar') {
    return evaluateSugar(measurement.value || 0, measurement.context || 'random');
  }
  return evaluatePulse(measurement.value || 0);
}

// اسم المستوى بالعربي للسطر المختصر
function levelName(level) {
  if (level === 'normal') return Strings.vitalNormal;
  if (level === 'slightlyHigh') return Strings.vitalSlightlyHigh;
  if (level === 'high' || level === 'critical') return Strings.vitalHigh;
  if (level === 'low') return Strings.vitalLow;
  return Strings.vitalLowCritical;
}

// ═══════════════ سطر قصير للعرض في السجل الأسبوعي ═══════════════
// مثال: «ضغط ١٣٠/٨٥ — طبيعي» أو «سكر صايم ١١٠ — طبيعي»
export function vitalShortLabel(measurement) {
  const status = evaluateVital(measurement);
  const name = levelName(status.level);
  if (measurement.type === 'bp') {
    return `ضغط ${formatArabicNumber(measurement.systolic)}/${formatArabicNumber(measurement.diastolic)} — ${name}`;
  }
  if (measurement.type === 'sugar') {
    const contextName = measurement.context === 'fasting' ? Strings.sugarFasting : Strings.sugarRandom;
    return `سكر ${contextName} ${formatArabicNumber(measurement.value)} — ${name}`;
  }
  return `نبض ${formatArabicNumber(measurement.value)} — ${name}`;
}
