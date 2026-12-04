// ═══════════════════════════════════════════════════════════
// الاتصال بـ Supabase
//
// خطوات التوصيل:
// 1) اعمل مشروع جديد على supabase.com
// 2) من إعدادات المشروع → API هتلاقي Project URL و anon public key
// 3) ارفع ملفات supabase/migrations في SQL Editor
//
// ملاحظة أمنية: مفتاح anon آمن للاستخدام لأن الـ RLS
// (سياسات الأمان في قاعدة البيانات) هو الحارس الحقيقي.
//
// المفاتيح دي نفس مفاتيح مشروع كبسولة المستخدمة في نسخة فلاتر.
// ═══════════════════════════════════════════════════════════

import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ⚠️ حط رابط مشروعك هنا
const supabaseUrl = 'https://otbqqyvokqcsddqnwwxc.supabase.co';

// ⚠️ حط مفتاح anon public هنا
const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im90YnFxeXZva3Fjc2RkcW53d3hjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MjYxODIsImV4cCI6MjExMTMwMjE4Mn0.wS2DH03y4sWIehIAUkOOtrlzoyN0sS0zlgHTpvTnw8k';

// AsyncStorage هو اللي بيحفظ جلسة الدخول على الجهاز —
// فالمستخدم مبيسجلش دخول كل مرة يفتح التطبيق.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
