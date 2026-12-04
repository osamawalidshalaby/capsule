# دليل Supabase في كبسولة

هذا الدليل يشرح **كيف يتكلم تطبيق كبسولة مع Supabase** من أول الاتصال لحد آخر استعلام، بطريقة مناسبة لطالب بيقرأ الكود لأول مرة. مش مطلوب تحفظه — ارجعله وقت ما تحتاجه.

---

## ١) Supabase ببساطة

Supabase هو **PostgreSQL** جاهز على السحابة، وفوقه خدمات جاهزة:

| الخدمة | استخدامها في كبسولة |
|---|---|
| **Postgres** | كل بيانات المستخدم: الأدوية، المواعيد، المياه، القياسات، الإعدادات. |
| **Auth** | تسجيل الدخول وإنشاء الحساب وإدارة الجلسة. بيانات الحساب نفسها في مخطط `auth` المحمي. |
| **Realtime** | تحديث شاشة المياه لحظيًا لما يتضاف كوب. |
| **RLS** (Row Level Security) | قواعد أمان داخل قاعدة البيانات نفسها: كل مستخدم يشوف بياناته هو فقط. |
| **Storage / Edge Functions** | غير مستخدمين في النسخة الحالية. |

**الفكرة المركزية:** التطبيق بيتكلم مع Postgres مباشرة عبر `supabase-js`، والأمان مش بيعتمد على الواجهة — بيعتمد على سياسات RLS في القاعدة.

---

## ٢) شرح سطر بسطر: `src/lib/supabase.js`

```js
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
```

- `react-native-url-polyfill/auto` — React Native مفيهاش `URL` كامل زي المتصفح. Supabase محتاجها، والسطر ده بيعبّي النقص تلقائيًا.
- `createClient` — الدالة اللي بتعمل عميل الاتصال.
- `AsyncStorage` — تخزين محلي على الجهاز (مش قاعدة بيانات). Supabase بيستخدمه لحفظ جلسة الدخول.

```js
const supabaseUrl = 'https://otbqqyvokqcsddqnwwxc.supabase.co';
const supabaseAnonKey = 'eyJ...';
```

- `supabaseUrl` — عنوان مشروعك.
- `supabaseAnonKey` — مفتاح `anon` العام. **مش سر**؛ بيتبعت مع كل تطبيق ويظهر في الـ APK. الأمان الحقيقي في RLS. أما `service_role` فهو **سري وممنوع** في أي كود عميل لأنه بيتخطى RLS.
- في النسخة الحالية المفاتيح مكتوبة داخل الملف (قرار مقصود خارج نطاق التبسيط الحالي). لو حبيت تنقلها لمتغيرات بيئة، ده تحسين منفصل.

```js
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
```

| الخيار | معناه |
|---|---|
| `storage: AsyncStorage` | الجلسة بتتحفظ على الجهاز، فالمستخدم مش بيسجل دخول كل مرة. |
| `autoRefreshToken: true` | الـ access token عمره قصير؛ العميل بيجدده تلقائيًا قبل انتهائه. |
| `persistSession: true` | يقرأ الجلسة المحفوظة أول ما التطبيق يفتح. |
| `detectSessionInUrl: false` | إحنا تطبيق موبايل مش ويب، فمفيش رابط في المتصفح نقرأ منه الجلسة. |

**ملاحظة:** ملف واحد فقط بينشئ العميل. أي استيراد تاني بياخد نفس النسخة (`export const supabase`)، فمفيش أكتر من اتصال أو أكتر من جلسة.

---

## ٣) دورة حياة الدخول: `AuthContext`

`src/context/AuthContext.js` هو الـ Context الوحيد في التطبيق. مسؤول عن الإجابة على سؤال واحد: **مين المستخدم الحالي؟**

```mermaid
sequenceDiagram
    participant App as RootLayout
    participant Ctx as AuthProvider
    participant SB as Supabase Auth
    participant Gate as AuthGate
    App->>Ctx: تحميل
    Ctx->>SB: getSession()
    SB-->>Ctx: session أو null
    Ctx->>Ctx: status = authenticated / unauthenticated
    Ctx->>SB: onAuthStateChange(...)
    SB-->>Ctx: دخول / خروج / تجديد توكن
    Ctx->>SB: fetchProfile(userId) من profiles
    SB-->>Ctx: full_name + chronic_conditions
    Gate-->>Gate: يقرر /(auth) أو /(tabs)
```

### الحالة اللي بيوفرها

| الحقل | المعنى |
|---|---|
| `status` | `'loading'` أول التشغيل · `'authenticated'` · `'unauthenticated'` |
| `userId` | `auth.users.id` |
| `email` | بريد المستخدم من الجلسة |
| `profile` | صف `profiles`: `{ full_name, chronic_conditions, ... }` |
| `fullName` | اختصار `profile.full_name` |
| `conditions` | اختصار `profile.chronic_conditions` (مصفوفة زي `['bp','sugar']`) |
| `setProfile` | تحديث الملف في الذاكرة بعد تغيير (مثل حفظ الأمراض من الإعدادات) |
| `signOut` | خروج + تصفير الحالة |

### الخطوات بالترتيب

1. **`getSession()`** — أول تشغيل: هل فيه جلسة محفوظة في `AsyncStorage`؟ لو فيه، الحالة `authenticated` فورًا.
2. **`onAuthStateChange`** — بعد كده أي دخول/خروج/تجديد بيحدّث الحالة. لازم نلغي الاشتراك عند إغلاق الـ Provider (`sub.subscription.unsubscribe()`).
3. **`fetchProfile(userId)`** — لما يبقى فيه `userId`، بنقرأ صف `profiles` مرة واحدة. لو الأخطاء حصلت بنسكت (`catch(() => {})`) لأن الصفحات بتعرف تتعامل مع `profile = null`.
4. **`signOut()`** — بينادي `authService.signOut()` ثم بيصفّر `userId` و`email` و`profile`.

### `AuthGate` في `src/app/_layout.js`

```js
const inAuthGroup = segments[0] === '(auth)';
if (status === 'authenticated' && inAuthGroup) router.replace('/home');
else if (status === 'unauthenticated' && !inAuthGroup) router.replace('/(auth)/login');
```

- مسجل دخول وداخل صفحة دخول → التبويبات.
- غير مسجل وداخل أي شاشة تانية → الدخول.
- `status === 'loading'` → مفيش تحويل؛ `src/app/index.js` بيعرض Splash.

---

## ٤) طبقة الخدمات: ليه الشاشة ما تتكلمش مع Supabase؟

القاعدة في المشروع: **الشاشة تعرض وتتفاعل، والخدمة تتكلم مع القاعدة.**

```js
// ✅ الصح — الشاشة بتستدعي خدمة
const meds = await medicationService.fetchMedications();

// ❌ ممنوع — الشاشة بتستورد supabase مباشرة
import { supabase } from '../lib/supabase';
```

**ليه؟**

1. **مكان واحد للتغيير:** لو الجدول أو الاستعلام اتغيّر، بتعدّل خدمة واحدة بدل كل الشاشات.
2. **اختبار أسهل:** تقدر تفهم كل استعلام في ملف صغير.
3. **فصل الاهتمامات:** الشاشة مش محتاجة تعرف أسماء الجداول ولا شكل `upsert`.
4. **أمان أعلى:** مفيش استعلامات عشوائية متفرقة في الواجهة.

كل خدمة بتتبع نفس النمط:

```js
const { data, error } = await supabase.from('table').select();
if (error) throw error;
return data;
```

`error` بيترمي للأعلى، والشاشة بتعرض رسالة عربية عبر `showMessage` و`friendlyError`.

### جدول الخدمات

| الخدمة | الجداول | العمليات |
|---|---|---|
| `authService` | `auth.users` · `profiles` | `signUp` · `signIn` · `signOut` · `fetchProfile` · `updateConditions` |
| `medicationService` | `medications` · `medication_schedules` | قراءة الأدوية والمواعيد، إضافة، تعديل (حذف المواعيد وإعادة إدراجها)، تشغيل/إيقاف، حذف |
| `doseService` | `medication_logs` | سجل اليوم/الفترة، تسجيل جرعة بـ `upsert` |
| `waterService` | `water_logs` | سجل اليوم/الفترة، إضافة كوب، حذف، اشتراك Realtime |
| `vitalService` | `vital_measurements` | قراءة آخر ٣٠ يوم/فترة، إضافة قراءة، حذف |
| `appointmentService` | `appointments` | قراءة، إضافة، تعديل، تأكيد الكشف، حذف |
| `settingsService` | `user_settings` | قراءة (مع إنشاء صف احتياطي)، تحديث الهدف/الإشعارات/الأوقات/تنبيه القياس |

---

## ٥) خريطة الجداول

### `profiles`

| العمود | النوع | ملاحظات |
|---|---|---|
| `id` | `uuid` PK | نفس `auth.users.id` |
| `full_name` | `text` | الاسم المعروض |
| `chronic_conditions` | `text[]` | `'bp'` / `'sugar'` / `'heart'` — أضيف في 0004 |
| `created_at` | `timestamptz` | |

**من يكتب:** Trigger عند التسجيل، و`authService.updateConditions` من الإعدادات. **من يقرأ:** `AuthContext` و`SettingsScreen`.

### `medications`

| العمود | النوع | ملاحظات |
|---|---|---|
| `id` | `uuid` PK | |
| `user_id` | `uuid` | مالك الدواء |
| `name` · `dosage` · `notes` | `text` | |
| `start_date` · `end_date` | `date` | موجودة في المخطط وغير مستخدمة في التطبيق — **لا تحذفها** |
| `is_active` | `boolean` | إيقاف التذكير بدون حذف |
| `created_at` | `timestamptz` | |

### `medication_schedules`

| العمود | النوع | ملاحظات |
|---|---|---|
| `id` | `uuid` PK | |
| `medication_id` | `uuid` | **مفيش `user_id` هنا** — الانتماء بيتعرف من جدول الأدوية الأب |
| `reminder_time` | `text` | نص ٢٤ ساعة `"08:30"` مع `check` |
| `repeat_days` | `int[]` | `[1..7]` = يوميًا |
| `is_enabled` | `boolean` | |

### `medication_logs`

| العمود | النوع | ملاحظات |
|---|---|---|
| `id` | `uuid` PK | |
| `user_id` | `uuid` | |
| `medication_id` | `uuid` | |
| `scheduled_at` | `timestamptz` | وقت الجرعة المفترض، مش وقت الضغط |
| `status` | `text` | `'taken'` أو `'skipped'` فقط |
| `recorded_at` | `timestamptz` | |
| — | `unique(medication_id, scheduled_at)` | أساس `upsert` |

**غياب الصف** معناه «لم تُسجَّل» — مش «فائتة». الحالة `late` بتتحسب في `doseHelper` من الوقت الحالي.

### `water_logs`

`id` · `user_id` · `amount_ml` (أكبر من صفر) · `logged_at`.

### `user_settings`

صف واحد لكل مستخدم (`user_id` هو الـ PK):

`daily_water_goal_ml` (افتراضي 2000) · `medication_notifications_enabled` · `water_notifications_enabled` · `water_reminder_times text[]` · `vitals_reminder_enabled` · `vitals_reminder_time` (`'08:00'`).

`settingsService.fetchSettings` بيعمل **self-heal**: لو الصف مش موجود، بيدرج صف جديد ويرجع القيم الافتراضية. ده بيحمي المستخدمين القدامى أو لو الـ Trigger اتأخر.

### `appointments`

`id` · `user_id` · `doctor_name` · `specialty` · `location` · `notes` · `appointment_at timestamptz` · `is_completed` · `created_at`.

### `vital_measurements`

| العمود | ملاحظات |
|---|---|
| `type` | `'bp'` / `'sugar'` / `'pulse'` |
| `systolic` · `diastolic` | للضغط فقط (٦٠–٣٠٠ / ٣٠–٢٠٠) |
| `value` | للسكر والنبض |
| `context` | `'fasting'` / `'random'` للسكر فقط |
| `note` · `measured_at` | |

وفيه `check` يضمن: الضغط لازم يكون له `systolic` و`diastolic`، والسكر/النبض لازم يكون لهم `value`.

---

## ٦) RLS — الحارس الحقيقي

كل جدول عليه `enable row level security`. لو مفيش policy مناسبة، **الاستعلام بيرجع صفر صفوف** (مش خطأ). ده أشهر سبب لـ «البيانات مش ظاهرة».

### النمط الأساسي

```sql
create policy "Users can view own medications"
  on public.medications for select
  using (auth.uid() = user_id);
```

- `auth.uid()` = معرّف المستخدم صاحب الجلسة الحالية.
- `user_id` = عمود المالك في الجدول.
- `using` بتتحقق من الصفوف المقروءة/المعدّلة/المحذوفة.
- `with check` بتتحقق من الصفوف الجديدة بعد الإدراج/التعديل.

### استثناء مهم: `medication_schedules`

الجدول مفيهوش `user_id`، فالحماية بتمر عبر الأب:

```sql
create policy "Users can view own schedules"
  on public.medication_schedules for select
  using (
    exists (
      select 1 from public.medications m
      where m.id = medication_id and m.user_id = auth.uid()
    )
  );
```

يعني: «اعرض الموعد لو الدواء اللي بيتبعه ملك المستخدم الحالي». نفس الشرط متكرر لـ insert/update/delete. لما تضيف موعد جديد لازم `medication_id` يكون لدواء يخص المستخدم، وإلا الـ `check` هيرفض.

### `profiles`

`using (auth.uid() = id)` — لأن الـ PK هو نفس معرّف المستخدم، مش `user_id`.

---

## ٧) Trigger إنشاء الحساب: `handle_new_user`

### المشكلة اللي بيحلها

Supabase Auth بينشئ صف في `auth.users`، لكن جداولنا في `public` مش بتتعبّى تلقائيًا. الـ Trigger بيسمع على `auth.users` وبينشئ:

- صف `profiles` بالاسم والأمراض.
- صف `user_settings` بالقيم الافتراضية.

### النسخة النهائية (في 0004 و`fix_handle_new_user.sql`)

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, chronic_conditions)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(
      (select array_agg(value::text)
       from json_array_elements_text(
         coalesce(new.raw_user_meta_data -> 'chronic_conditions', '[]'::json)
       )),
      '{}'
    )
  )
  on conflict (id) do update
    set chronic_conditions = excluded.chronic_conditions;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;
```

نقاط مهمة:

- `security definer` — الدالة بتشتغل بصلاحيات صاحبها، فتقدر تكتب في `public` أثناء التسجيل.
- `set search_path = public` — حماية من مخططات مضللة.
- `raw_user_meta_data` — نفس البيانات اللي `authService.signUp` بيبعتها في `options.data`.
- `json_array_elements_text` — بتحوّل مصفوفة JSON (`["bp","sugar"]`) لمصفوفة Postgres (`{bp,sugar}`).
- `on conflict do nothing/update` — التسجيل ما يفشلش لو الصف موجود.

### ليه `fix_handle_new_user.sql`؟

لو التسجيل رجّع **500 / «Database error saving new user»**، السبب غالبًا:

1. Trigger قديم متبقي على `auth.users` من مشروع تاني.
2. نسخة قديمة من `handle_new_user` مش متوافقة مع الأعمدة الجديدة.

الملف بيعمل فحص للـ triggers، يمسح `on_auth_user_created`، يعيد تعريف الدالة بالنسخة النهائية، ويعيد إنشاء الـ Trigger. **نفّذه يدويًا في SQL Editor** عند الحاجة.

---

## ٨) Realtime في `waterService.subscribeToWaterChanges`

```js
const channel = supabase
  .channel('water_logs_live')
  .on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'water_logs', filter: `user_id=eq.${userId}` },
    () => onChange()
  )
  .subscribe();

return function unsubscribe() {
  supabase.removeChannel(channel);
};
```

- `channel('water_logs_live')` — قناة منطقية.
- `event: '*'` — إدراج/تعديل/حذف.
- `filter` — Realtime يبعتش إلا صفوف المستخدم الحالي، وده بيقلل الترافيك ويمنع تسريب بيانات.
- `onChange` — في `WaterScreen` هو `loadData`، فبيعيد قراءة السجل كامل. بسيط ومضمون.
- **الإلغاء إجباري:** `useEffect` بيرجع `unsubscribe`، وإلا القناة تفضل مفتوحة بعد الخروج من الشاشة وتتكرر.

**شرط التشغيل:** الجدول لازم يكون مضاف لـ publication اسمه `supabase_realtime`. ده بيحصل في `0003_appointments_and_realtime.sql` داخل بلوك `do $$` آمن للتكرار. لو الجدول مش مضاف، الاشتراك بينجح لكن مفيش أحداث بتوصل.

**RLS مع Realtime:** Supabase Realtime بيحترم RLS. المستخدم ما بيشوفش إلا الصفوف المسموح له بيها.

---

## ٩) ترتيب تنفيذ الميجريشن

| الترتيب | الملف | المحتوى |
|---|---|---|
| ١ | `supabase/migrations/0001_initial_schema.sql` | `profiles` · `medications` · `medication_schedules` · `medication_logs` · `water_logs` · `user_settings` + RLS + أول نسخة من `handle_new_user` |
| ٢ | `supabase/migrations/0003_appointments_and_realtime.sql` | `appointments` + RLS + إضافة `water_logs` و`medication_logs` للـ Realtime |
| ٣ | `supabase/migrations/0004_health_vitals.sql` | `profiles.chronic_conditions` + `vital_measurements` + عمودا تنبيه القياس + تحديث `handle_new_user` |
| عند الحاجة | `supabase/fix_handle_new_user.sql` | إصلاح خطأ 500 عند التسجيل (مسح/إعادة إنشاء الـ Trigger) |

**ملاحظة:** مفيش ملف `0002` — الترقيم مش متصل، وده مقصود/تاريخي. نفّذ الموجود بالترتيب أعلاه.

بعد أي تغيير في المخطط، حدّث `src/services/` والأنواع (لو هتضيف TypeScript لاحقًا) ثم اختبر الشاشة.

---

## ١٠) أخطاء شائعة وحلولها

| العرض | السبب المحتمل | الحل |
|---|---|---|
| 500 «Database error saving new user» | Trigger قديم أو نسخة قديمة من `handle_new_user` | نفّذ `supabase/fix_handle_new_user.sql` |
| البيانات بتظهر فاضية بدون خطأ | RLS مفعّل ومفيش policy مناسبة، أو `user_id` مختلف | راجع policies وتأكد إن الاستعلام بيخص المستخدم الحالي |
| `medication_schedules` مش بتتحفظ | `medication_id` مش ملك المستخدم | تأكد إن الدواء اتضاف بنفس `user_id` |
| الجلسة بتنتهي كثير | `autoRefreshToken` متوقف أو التخزين مش AsyncStorage | راجع `src/lib/supabase.js` |
| تسجيل جرعة بيعمل صف مكرر | `onConflict` غلط | لازم `'medication_id,scheduled_at'` |
| الجرعة بتتسجل مرتين | `scheduled_at` بيتبني بتوقيت مختلف | `recordDose` بياخد `Date` ويحوّله `toISOString`؛ لا تغيّر طريقة بناء الوقت |
| الهدف/الإعدادات مش موجودة | صف `user_settings` ناقص | `fetchSettings` بيعالجه تلقائيًا، أو أعد تنفيذ 0001 |
| Realtime مش بيحدّث | الجدول مش في publication | نفّذ 0003 أو أضف الجدول يدويًا |
| Supabase بيرفض العملية بسبب `service_role` | مفتاح خاطئ في العميل | استخدم `anon` فقط؛ `service_role` للسيرفر فقط |
| التاريخ بيظهر غلط | فرق توقيت بين الجهاز وUTC | الحفظ `toISOString` والعرض `Intl` محليًا؛ اختبر على توقيت مصر |

---

## ١١) وصفة إضافة ميزة جديدة

مثال: «سجل وزن يومي».

1. **Migration:** أنشئ `0005_weight_logs.sql` بجدول `weight_logs` فيه `user_id` + RLS بنمط `auth.uid() = user_id`. نفّذه في SQL Editor.
2. **Service:** أنشئ `src/services/weightService.js` بنفس نمط الخدمات (`fetchBetween` · `addLog` · `deleteLog`)، و`if (error) throw error`.
3. **Screen:** أنشئ شاشة في `src/screens/weight/` أو أضف قسمًا داخل «صحتي»، واستخدم `PageWrapper` و`AppTextField` و`AppButton`.
4. **Route:** أضف ملف `src/app/weight-form.js` بسطر `export { default } from '../screens/weight/WeightFormScreen';` وسجّله في `src/app/_layout.js` لو مش تبويب.
5. **Auth:** استخدم `userId` من `useAuth()`، ومتعملش استعلام قبل ما `userId` يبقى موجود.
6. **Reminder (لو لزم):** أضف دالة في `src/reminders.js` بنفس نمط `scheduleVitalsReminder` (identifier ثابت + `Platform.OS === 'web'` guard).
7. **Docs:** حدّث `docs/SCREENS_MAP.md` (الجدول + قسم الصفحة) و`README.md` لو الشاشة جديدة.

**قائمة تحقق قبل الدمج:** RLS موجودة · الخدمة بترمي الأخطاء · الشاشة بتستخدم `PageWrapper` · `npx expo lint` نضيف · جرّبت على جهاز/محاكي أندرويد.

---

## ١٢) مصطلحات سريعة

| المصطلح | معناه |
|---|---|
| `anon key` | مفتاح عام للعميل، آمن مع RLS. |
| `service_role` | مفتاح إداري بيتخطى RLS — **ممنوع في التطبيق**. |
| `RLS` | قواعد أمان على مستوى الصفوف. |
| `policy` | قاعدة RLS واحدة (select/insert/update/delete). |
| `auth.uid()` | معرّف المستخدم صاحب الجلسة. |
| `upsert` | إدراج أو تحديث لو موجود. |
| `onConflict` | الأعمدة اللي بتحدد «موجود». |
| `Trigger` | دالة بتتنفذ تلقائيًا عند حدث على جدول. |
| `publication` | قائمة الجداول اللي Realtime بيبعت تغييراتها. |
