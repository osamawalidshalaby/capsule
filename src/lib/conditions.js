// ═══════════════════════════════════════════════════════════
// الأمراض المزمنة المدعومة + ربط كل مرض بنوع القياس
//
// مكان واحد بدل تكرار المصفوفة في التسجيل والإعدادات، وبدل
// تعريف CONDITION_TO_TYPE جوه شاشة «صحتي».
// ═══════════════════════════════════════════════════════════

import { Strings } from './strings';

export const CONDITIONS = [
  { key: 'bp', label: Strings.conditionBp, icon: 'speedometer' },
  { key: 'sugar', label: Strings.conditionSugar, icon: 'water' },
  { key: 'heart', label: Strings.conditionHeart, icon: 'heart' },
];

// نوع القياس اللي بيتابع كل مرض: الضغط → bp، السكري → sugar، القلب → النبض
export const CONDITION_TO_TYPE = { bp: 'bp', sugar: 'sugar', heart: 'pulse' };
