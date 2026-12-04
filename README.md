# كبسولة 💊

**رفيقك اليومي للالتزام بالأدوية وشرب الماء** — تطبيق موبايل يساعد كبار السن والمرضى على التزام الأدوية والمياه ومواعيد الدكاترة.

دي نسخة **React Native (Expo)** من التطبيق — منقولة من نسخة Flutter بنفس الشاشات ونفس قاعدة البيانات بالظبط.

---

## الشاشات

| الشاشة | المسار | المسؤول عنه |
|---|---|---|
| البداية + الدخول + الحساب | `src/screens/auth` | |
| الرئيسية (جرعات النهاردة) | `src/screens/home` | |
| أدويتي + فورم الدواء | `src/screens/medications` | |
| المياه (دفتر المياه) | `src/screens/water` | |
| صحتي (القياسات والنصايح) | `src/screens/health` | |
| مواعيد الدكاترة | `src/screens/appointments` | |
| سجل الالتزام | `src/screens/history` | |
| الإعدادات + اختبار الصوت | `src/screens/settings` | |

**كل صفحة في فولدر مستقل** — `Screen.js` + فولدر `components/` للمكونات الخاصة بيها، عشان كل فرد في الفريق يبقى مسؤول عن صفحة واحدة يفهمها ويناقشها.

## أهم ميزة: التذكير الصوتي 🔊

الكود كله في ملف واحد: `src/reminders.js`

1. **الإشعارات المجدولة** (`expo-notifications`): تذكير يومي لكل وقت جرعة دواء + تذكيرات المياه + تنبيه القياس + المواعيد (قبل بيوم وقبل بساعة). بتتسجل على الجهاز نفسه — بتشتغل بدون إنترنت.
2. **النطق بالعربي** (`expo-speech`): لما إشعار دواء يوصل والتطبيق شغال، التطبيق بينطق «يا محمود، ده ميعاد دواء كونكور.» وجرّبها من إعدادات التطبيق بـ **«جرّب صوت الدواء»**.

> ⚠️ **فرق عن نسخة فلاتر:** هناك النطق كان بيشتغل حتى لو التطبيق مقفول لأنه معمول بكود Android أصلي معقد (AlarmManager + TTS بكود Kotlin). هنا النسخة البسيطة: الإشعار بيوصلك عادي في أي وقت، لكن النطق بيشتغل لما التطبيق يكون مفتوح أو شغال في الخلفية. ده تقديم واعي للبساطة.

## التشغيل

```bash
npm install
npx expo start          # dev server
npx expo run:android    # أول مرة: development build (الإشعارات مش شغالة في Expo Go)
npx expo lint           # فحص الكود
```

**مهم:** إشعارات أندرويد مش متاحة في Expo Go — لازم development build بأمر `npx expo run:android` أو `eas build --profile development`.

**المنصة المستهدفة حاليًا:** أندرويد. منتقيات التاريخ والوقت في الفورمات هي منتقيات أندرويد الأصلية (`DateTimePickerAndroid`)، ودعم iOS خارج النطاق الحالي.

## قاعدة البيانات (Supabase)

نفس مشروع Supabase المستخدم في نسخة فلاتر — المفاتيح في `src/lib/supabase.js`.

ملفات `supabase/migrations/` منقولة كما هي:
- `0001_initial_schema.sql` — الجداول الأساسية + RLS
- `0003_appointments_and_realtime.sql` — جدول المواعيد + Realtime
- `0004_health_vitals.sql` — القياسات الصحية

لو بتعمل مشروع Supabase جديد: نفّذ الملفات التلاتة بالترتيب في **SQL Editor** من لوحة تحكم Supabase، وحط مفاتيح مشروعك في `src/lib/supabase.js`.

**الجداول:** `profiles` · `medications` · `medication_schedules` · `medication_logs` · `water_logs` · `user_settings` · `appointments` · `vital_measurements`

### ملاحظة مهمة عن البناء على Windows

- `expo prebuild` بيفشل لو مسار المشروع فيه حروف عربية — مفيش مشكلة: مجلد `android/` جاهز ومعمول ومتكوميت لا (gitignored)، والبناء بيكمل عادي.
- الاسم الداخلي لمشروع Gradle لازم يكون ASCII (`name: "kabsoula"` في app.json) — لو عديت الاسم لعربي وسميت إعادة prebuild، عدّل `rootProject.name` في `android/settings.gradle` للإنجليزي.
- الاسم العربي «كبسولة» اللي بيظهر تحت الأيقونة بيأتي من `android/app/src/main/res/values/strings.xml` (`app_name`) — بعد أي `prebuild` نظيف لازم ترجعه لعربي (سطر واحد بـ sed أو يدويًا).

## التعلم

فولدر **`learning/`** فيه كورس HTML كامل (زي نسخة فلاتر): افتح `learning/index.html` في المتصفح. بيشرح من أساسيات JavaScript لحد بناء ميزة كاملة في كبسولة، وكل درس بينتهي بكويز.

ولشرح الكود نفسه:

- **[`docs/SCREENS_MAP.md`](docs/SCREENS_MAP.md)** — خريطة كل شاشة: المسار، الملفات، الخدمات، الجداول، المكوّنات، والحالات.
- **[`docs/SUPABASE_GUIDE.md`](docs/SUPABASE_GUIDE.md)** — شرح Supabase من الاتصال والجلسة لحد RLS والـ Realtime والميجريشن.

## القرارات المعمارية (مختصرة)

- **JavaScript بدون TypeScript** — أبسط للقراءة والمناقشة.
- **بدون إدارة حالة مركزية** — الـ Context الوحيد هو حالة الدخول (`src/context/AuthContext.js`)، وكل شاشة بتدير بياناتها بنفسها.
- **الشاشات لا تتكلم مع Supabase مباشرة** — كل النداءات من `src/services/`.
- **كل النصوص العربية في مكان واحد** (`src/lib/strings.js`) — منقول من فلاتر حرفياً.
- **الثيم موحد** (`src/lib/theme.js`) — نفس ألوان ومسافات فلاتر بالظبط.
