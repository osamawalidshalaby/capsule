# خريطة شاشات كبسولة

هذا الملف دليل قراءة عملي: لكل صفحة تعرف **ليه موجودة**، **فين كودها**، **بتقرأ وتكتب إيه**، و**إيه المكوّنات اللي جواها**، وإيه الحالات اللي بتظهر للمستخدم. اقرأ الملف ده مع الكود — مش بدلًا منه.

---

## ١) رحلة المستخدم العامة

```mermaid
flowchart TD
    A["بدء التطبيق<br/>src/app/index.js"] --> B{"AuthGate<br/>status = loading؟"}
    B -- نعم --> C["SplashScreen<br/>لوجو + انتظار"]
    B -- لا --> D{"فيه جلسة محفوظة؟"}
    D -- لا --> E["/(auth)/login"]
    E --> F["/(auth)/register"]
    D -- نعم --> G["/(tabs)/home"]
    G --> H["/medications"]
    G --> I["/water"]
    G --> J["/health"]
    G --> K["/appointments"]
    G --> L["/history"]
    G --> M["/settings"]
    H --> N["/medication-form"]
    J --> O["/measurement-form"]
    K --> P["/appointment-form"]
    M -->|تسجيل خروج| E
```

**الفكرة:** `src/app/_layout.js` فيه `AuthProvider` و`AuthGate`. كل ما حالة الدخول تتغير، `AuthGate` بيحوّل المستخدم بين مجموعة `(auth)` ومجموعة `(tabs)`. الشاشات نفسها مش بتعمل تنقّل بعد الدخول/الخروج — بتسيب القرار للبوابة.

> ملاحظة: شاشات التبويبات الستة بتظهر في شريط سفلي واحد من `src/app/(tabs)/_layout.js`. الشاشات الفرعية (`settings` والفورمات الثلاثة) بتفتح فوق التبويبات بـ `router.push`.

---

## ٢) جدول الشاشات

| الشاشة | المسار | ملف المسار في `src/app` | ملف الشاشة في `src/screens` | الجداول |
|---|---|---|---|---|
| البداية | `/` | `index.js` | `splash/SplashScreen.js` | — |
| تسجيل الدخول | `/(auth)/login` | `(auth)/login.js` | `auth/login/LoginScreen.js` | `auth.users` (عبر Supabase Auth) |
| إنشاء الحساب | `/(auth)/register` | `(auth)/register.js` | `auth/register/RegisterScreen.js` | `auth.users` + `profiles` و`user_settings` (Trigger) |
| الرئيسية | `/(tabs)/home` | `(tabs)/home.js` | `home/HomeScreen.js` | `medications` · `medication_schedules` · `medication_logs` · `water_logs` · `appointments` |
| أدويتي | `/(tabs)/medications` | `(tabs)/medications.js` | `medications/MedicationsScreen.js` | `medications` · `medication_schedules` · `user_settings` |
| إضافة/تعديل دواء | `/medication-form` | `medication-form.js` | `medications/MedicationFormScreen.js` | `medications` · `medication_schedules` · `user_settings` |
| المياه | `/(tabs)/water` | `(tabs)/water.js` | `water/WaterScreen.js` | `water_logs` · `user_settings` |
| صحتي | `/(tabs)/health` | `(tabs)/health.js` | `health/HealthScreen.js` | `vital_measurements` |
| قياس جديد | `/measurement-form` | `measurement-form.js` | `health/MeasurementFormScreen.js` | `vital_measurements` |
| المواعيد | `/(tabs)/appointments` | `(tabs)/appointments.js` | `appointments/AppointmentsScreen.js` | `appointments` |
| موعد جديد/تعديل | `/appointment-form` | `appointment-form.js` | `appointments/AppointmentFormScreen.js` | `appointments` |
| السجل | `/(tabs)/history` | `(tabs)/history.js` | `history/HistoryScreen.js` | `medication_logs` · `water_logs` · `vital_measurements` |
| الإعدادات | `/settings` | `settings.js` | `settings/SettingsScreen.js` | `user_settings` · `profiles` · `medications` · `medication_schedules` |

**قاعدة ثابتة:** ملفات `src/app` كلها سطر واحد (`export { default } from ...`). الكود الحقيقي دايمًا في `src/screens`.

---

## ٣) الصفحات صفحة صفحة

### ٣.١ Splash — شاشة البداية

1. **الغرض:** شاشة ثابتة تظهر أثناء انتظار `AuthContext` وهو بيقرأ الجلسة المحفوظة. بتطمّن المستخدم إن التطبيق شغال.
2. **المسار والملفات:** `/` → `src/app/index.js` → `src/screens/splash/SplashScreen.js`.
3. **يقرأ/يكتب:** لا يقرأ ولا يكتب في قاعدة البيانات. بيقرأ `status` من `useAuth()` بس.
4. **المكوّنات الفرعية:** `CapsuleLogo`، `ActivityIndicator` من React Native.
5. **الحالات:** تحميل فقط (لوجو + اسم + شعار + مؤشر انتظار). مفيش حالة فاضية أو خطأ.
6. **الأزرار والتنقل:** مفيش أزرار. `useEffect` في `src/app/index.js` بينادي `router.replace('/home')` أو `router.replace('/(auth)/login')` حسب الحالة (ونفس القرار متكرر في `AuthGate`).
7. **ابدأ القراءة من هنا:** `src/app/index.js` ثم `AuthContext.js` ثم `SplashScreen.js`.

---

### ٣.٢ Login — تسجيل الدخول

1. **الغرض:** إدخال البريد وكلمة المرور، والتحقق من الحقول محليًا قبل أي طلب شبكة.
2. **المسار والملفات:** `/(auth)/login` → `src/app/(auth)/login.js` → `src/screens/auth/login/LoginScreen.js` + `components/LoginForm.js`.
3. **يقرأ/يكتب:** `authService.signIn(email, password)` → Supabase Auth (`auth.users`). مفيش قراءة/كتابة مباشرة لجداول `public`.
4. **المكوّنات الفرعية:** `CapsuleLogo`، `AppTextField` (بحقل بريد `ltr` وحقل كلمة مرور بعين الإظهار)، `AppButton`.
5. **الحالات:** تحميل داخل الزر (`loading`) · خطأ تحت الحقل من `required`/`email` · خطأ شبكة أو بيانات غلط من `friendlyError` في Toast · نجاح = `AuthGate` بيحوّل تلقائيًا للتبويبات.
6. **الأزرار والتنقل:** «تسجيل الدخول» → `signIn` · «اعمل حساب جديد» → `router.push('/(auth)/register')` · رجوع النظام يخرج من الشاشة.
7. **ابدأ القراءة من هنا:** `LoginForm.js` (التحقق ثم `submit`) → `authService.signIn` → `friendlyError` في `src/lib/dateTime.js`.

---

### ٣.٣ Register — إنشاء الحساب

1. **الغرض:** إنشاء حساب جديد مع الاسم والبريد وكلمة المرور، واختيار الأمراض المزمنة (اختياري) عشان التطبيق يظبط القياسات والنصايح.
2. **المسار والملفات:** `/(auth)/register` → `src/app/(auth)/register.js` → `src/screens/auth/register/RegisterScreen.js` + `components/RegisterForm.js` + `src/screens/settings/components/ConditionChips.js`.
3. **يقرأ/يكتب:** `authService.signUp(email, password, fullName, conditions)`. الأمراض بتتبعت في `options.data` (user metadata)، والـ Trigger `handle_new_user` بيكتب صف `profiles` (بالاسم والأمراض) وصف `user_settings`.
4. **المكوّنات الفرعية:** `CapsuleLogo`، `AppTextField` ×3، `ConditionChips` (نفس المستخدم في الإعدادات)، `AppButton`.
5. **الحالات:** تحميل داخل الزر · أخطاء تحقق تحت الحقول (`required` + `email` + `password`) · خطأ من Supabase عبر `friendlyError` · نجاح فوري (`signedIn`) أو رسالة تأكيد البريد (`confirmationRequired`) ثم رجوع.
6. **الأزرار والتنقل:** «إنشاء الحساب» → `signUp` · سهم الرجوع أعلى الشاشة → `router.back()` · «سجل دخولك» → `router.back()`.
7. **ابدأ القراءة من هنا:** `RegisterForm.js` (التحقق و`toggleCondition`) → `conditionChips` → `authService.signUp` → Trigger في `supabase/migrations/0004_health_vitals.sql`.

---

### ٣.٤ Home — الرئيسية

1. **الغرض:** لوحة اليوم: ترحيب بالمستخدم، عداد الجرعات المسجلة، شريط مياه مختصر، جرعات النهاردة (قادمة/متأخرة ثم المسجلة)، وأقرب موعد دكتور.
2. **المسار والملفات:** `/(tabs)/home` → `src/app/(tabs)/home.js` → `src/screens/home/HomeScreen.js` + `components/HomeHero.js`.
3. **يقرأ/يكتب:**
   - يقرأ: `medicationService.fetchMedications` · `fetchSchedules` · `doseService.fetchLogsForDay` · `appointmentService.fetchAppointments` · `waterService.fetchTodayLogs`.
   - يكتب: `doseService.recordDose` (upsert في `medication_logs`).
   - الجداول: `medications`, `medication_schedules`, `medication_logs`, `water_logs`, `appointments`.
4. **المكوّنات الفرعية:** `HomeHero` · `SectionHeader` · `DoseCard` · `AppointmentCard` · `EmptyState` · `PageWrapper`.
5. **الحالات:** تحميل (`RefreshControl`) · فاضي (`EmptyState` لو مفيش أدوية) · «التزمت بكل جرعات النهاردة» لو مفيش جرعات معلّقة · خطأ Toast من `Strings.errorGeneric` · نجاح تسجيل الجرعة Toast ثم إعادة تحميل.
6. **الأزرار والتنقل:** ترس الإعدادات → `/settings` · شريط المياه → `/water` · «تناولتها/تخطي» في `DoseCard` · «إضافة دواء» في الحالة الفاضية → `/medication-form` · السحب للأسفل = إعادة تحميل.
7. **ابدأ القراءة من هنا:** `HomeScreen.js` → `HomeHero.js` → `src/lib/doseHelper.js` (دالة `computeTodayDoses`) → `DoseCard.js`.

---

### ٣.٥ Medications — أدويتي

1. **الغرض:** قائمة كل الأدوية بأرقام، مع مفاتيح تشغيل/إيقاف التذكير وأزرار تعديل وحذف.
2. **المسار والملفات:** `/(tabs)/medications` → `src/app/(tabs)/medications.js` → `src/screens/medications/MedicationsScreen.js`.
3. **يقرأ/يكتب:**
   - يقرأ: `medicationService.fetchMedications` · `fetchSchedules` · `settingsService.fetchSettings`.
   - يكتب: `medicationService.setActive` · `deleteMedication`.
   - الجداول: `medications`, `medication_schedules`, `user_settings`.
   - بعد أي تغيير: `scheduleMedicationReminders` في `src/reminders.js` لإعادة جدولة الإشعارات المحلية.
4. **المكوّنات الفرعية:** `PageHeading` (وبجانبه زر الإضافة) · `MedicationCard` · `EmptyState` · `ActivityIndicator` · `PageWrapper`.
5. **الحالات:** تحميل · فاضي (`EmptyState` بزر إضافة) · خطأ Toast · نجاح حذف Toast · حذف يحتاج تأكيد `Alert`.
6. **الأزرار والتنقل:** «إضافة دواء» → `/medication-form` · تعديل بطاقة → `/medication-form?id=...` · حذف → تأكيد ثم حذف · مفتاح التذكير → `setActive` + إعادة جدولة · سحب للأسفل = إعادة تحميل.
7. **ابدأ القراءة من هنا:** `MedicationsScreen.js` → `MedicationCard.js` → `medicationService.js` → `reminders.js` (قسم الأدوية).

---

### ٣.٦ MedicationForm — إضافة/تعديل دواء

1. **الغرض:** فورم واحد للحالتين. وجود `id` في الـ params يعني «تعديل» وبيحمّل بيانات الدواء ومواعيده. فيه إكمال تلقائي من قائمة الأدوية المصرية.
2. **المسار والملفات:** `/medication-form` → `src/app/medication-form.js` → `src/screens/medications/MedicationFormScreen.js` + `components/DrugAutocomplete.js`.
3. **يقرأ/يكتب:**
   - يقرأ: `medicationService.fetchMedications` · `fetchSchedules` · `settingsService.fetchSettings`.
   - يكتب: `addMedication` أو `updateMedication` (تحديث الدواء ثم حذف وإعادة إدراج المواعيد).
   - الجداول: `medications`, `medication_schedules`, `user_settings`.
   - بعد الحفظ: إعادة جدولة تذكيرات الأدوية.
4. **المكوّنات الفرعية:** `DrugAutocomplete` (بحث `searchDrugs` + اقتراح الجرعة الشائعة) · `AppTextField` ×3 · منتقي وقت النظام `DateTimePickerAndroid` · شرائح الأوقات · `AppButton`.
5. **الحالات:** تحميل بيانات التعديل في `useEffect` · خطأ اسم الدواء تحت الحقل · «مفيش وقت مسجل» · خطأ Toast · نجاح Toast ثم `router.back()`.
6. **الأزرار والتنقل:** «حفظ» → إضافة/تحديث ثم رجوع · «إضافة وقت» → منتقي الوقت · «×» على الشريحة → حذف الوقت · رجوع النظام.
7. **ابدأ القراءة من هنا:** `MedicationFormScreen.js` (`useEffect` التعديل ثم `addTime` ثم `save`) → `DrugAutocomplete.js` → `medicationService.updateMedication`.

---

### ٣.٧ Water — دفتر المياه

1. **الغرض:** تسجيل أكواب المياه اليومية ومتابعة التقدم نحو الهدف، مع تحديث لحظي لو الكوب اتضاف من جهاز تاني.
2. **المسار والملفات:** `/(tabs)/water` → `src/app/(tabs)/water.js` → `src/screens/water/WaterScreen.js`.
3. **يقرأ/يكتب:**
   - يقرأ: `waterService.fetchTodayLogs` · `settingsService.fetchSettings`.
   - يكتب: `waterService.addLog` · `deleteLog`.
   - الجداول: `water_logs`, `user_settings`.
   - Realtime: `waterService.subscribeToWaterChanges` (channel + filter `user_id=eq...`).
4. **المكوّنات الفرعية:** `WaterProgressCard` · `SectionHeader` · زرّي 250/500 · صفوف السجل.
5. **الحالات:** فاضي («لسه مفيش أكواب النهاردة») · نجاح إضافة Toast (أو رسالة الوصول للهدف) · خطأ Toast · تأكيد قبل الحذف.
6. **الأزرار والتنقل:** «كوب 250ml» و«زجاجة 500ml» → `addWater` · سلة المهملات → تأكيد ثم حذف · الشاشة بتعيد التحميل عند فتح التاب وعند أي حدث Realtime (مفيش pull-to-refresh مخصص هنا).
7. **ابدأ القراءة من هنا:** `WaterScreen.js` (`loadData` و`addWater` و`useEffect` الاشتراك) → `waterService.subscribeToWaterChanges` → `WaterProgressCard.js`.

---

### ٣.٨ Health — صحتي

1. **الغرض:** عرض آخر قياس لكل مرض مسجل، نصائح مخصصة حسب الأمراض، وقياسات آخر ٧ أيام مع إمكانية الحذف.
2. **المسار والملفات:** `/(tabs)/health` → `src/app/(tabs)/health.js` → `src/screens/health/HealthScreen.js`.
3. **يقرأ/يكتب:**
   - يقرأ: `vitalService.fetchRecent(30)`.
   - يكتب: `vitalService.deleteMeasurement`.
   - الجداول: `vital_measurements`.
4. **المكوّنات الفرعية:** `PageHeading` · `AppButton` · `SectionHeader` · `VitalStatusBadge` · بطاقة قراءة محلية `LatestReadingCard` · بطاقات نصايح من `src/lib/healthAdvice.js`.
5. **الحالات:** مفيش أمراض مسجلة (`Strings.noConditionsHint`) · مفيش قياسات (`Strings.noMeasurementsHint`) · خطأ Toast · نجاح حذف Toast.
6. **الأزرار والتنقل:** «سجّل قياس جديد» → `/measurement-form` · سلة المهملات → تأكيد ثم حذف.
7. **ابدأ القراءة من هنا:** `HealthScreen.js` → `src/lib/conditions.js` (`CONDITION_TO_TYPE`) → `src/lib/vitalsEvaluator.js` → `healthAdvice.js`.

---

### ٣.٩ MeasurementForm — قياس جديد

1. **الغرض:** تسجيل قراءة ضغط أو سكر أو نبض. الأقسام الظاهرة تتحدد بأمراض المستخدم، وبعد الحفظ تظهر نتيجة التقييم في نافذة.
2. **المسار والملفات:** `/measurement-form` → `src/app/measurement-form.js` → `src/screens/health/MeasurementFormScreen.js`.
3. **يقرأ/يكتب:** `vitalService.addMeasurement` → جدول `vital_measurements`. مفيش قراءة مباشرة؛ التقييم بيتم محليًا بـ `evaluateVital`.
4. **المكوّنات الفرعية:** `AppTextField` · `ChoiceButton` محلي (صايم/عشوائي) · منتقي وقت النظام · `VitalResultCard` داخل `Modal` · `AppButton` · `PageWrapper`.
5. **الحالات:** تحقق ناقص تحت الحقول (`numberInRange`) · لا أمراض مسجلة → تنبيه لتسجيلها من الإعدادات · خطأ Toast · نجاح = `Modal` بنتيجة القراءة ثم رجوع.
6. **الأزرار والتنقل:** «حفظ القياس» → `addMeasurement` → Modal · «تمام» في الـ Modal → `router.back()` · سطر الوقت → منتقي الوقت.
7. **ابدأ القراءة من هنا:** `MeasurementFormScreen.js` (`save` وبناء `measurement`) → `vitalsEvaluator.js` → `VitalStatusBadge.js`.

---

### ٣.١٠ Appointments — المواعيد

1. **الغرض:** دفتر زيارات الدكتور مقسّم ٣ أقسام: قادمة، فاتت من غير تأكيد، ومكتملة. كل بطاقة فيها تأكيد الكشف وتعديل وحذف.
2. **المسار والملفات:** `/(tabs)/appointments` → `src/app/(tabs)/appointments.js` → `src/screens/appointments/AppointmentsScreen.js`.
3. **يقرأ/يكتب:**
   - يقرأ: `appointmentService.fetchAppointments`.
   - يكتب: `setCompleted` · `deleteAppointment`.
   - الجداول: `appointments`.
   - بعد أي تغيير: `scheduleAppointmentReminders` لإعادة جدولة تذكيرات «قبل يوم» و«قبل ساعة».
4. **المكوّنات الفرعية:** `PageHeading` (زر موعد جديد) · `SectionHeader` ×3 · `AppointmentCard` · `EmptyState` · `PageWrapper`.
5. **الحالات:** تحميل نصي · فاضي (`EmptyState`) · خطأ Toast · نجاح حذف Toast · تأكيد قبل الحذف.
6. **الأزرار والتنقل:** «موعد جديد» → `/appointment-form` · تعديل → `/appointment-form?id=...` · «تأكيد الكشف/إلغاء التأكيد» → `setCompleted` · حذف → تأكيد · سحب للأسفل = إعادة تحميل.
7. **ابدأ القراءة من هنا:** `AppointmentsScreen.js` (تقسيم المصفوفة إلى ٣ أقسام) → `AppointmentCard.js` → `appointmentService.js` → `reminders.js` (قسم المواعيد).

---

### ٣.١١ AppointmentForm — موعد جديد/تعديل

1. **الغرض:** إدخال بيانات الزيارة (دكتور، تخصص، مكان، ملاحظات) واختيار التاريخ والوقت بمنتقي النظام. الافتراضي بكرة الساعة ١٠:٠٠.
2. **المسار والملفات:** `/appointment-form` → `src/app/appointment-form.js` → `src/screens/appointments/AppointmentFormScreen.js`.
3. **يقرأ/يكتب:**
   - يقرأ: `appointmentService.fetchAppointments` في وضع التعديل وفي إعادة الجدولة.
   - يكتب: `addAppointment` أو `updateAppointment`.
   - الجداول: `appointments`.
   - بعد الحفظ: إعادة جدولة تذكيرات المواعيد.
4. **المكوّنات الفرعية:** `AppTextField` ×4 · سطرا اختيار التاريخ/الوقت (`DateTimePickerAndroid` بخطوتين) · `AppButton` · `PageWrapper`.
5. **الحالات:** خطأ اسم الدكتور تحت الحقل · خطأ Toast · نجاح Toast ثم رجوع · مؤشر تحميل داخل الزر.
6. **الأزرار والتنقل:** أي سطر تاريخ/وقت → منتقي التاريخ ثم الوقت · «حفظ» → إضافة/تحديث ثم رجوع · رجوع النظام.
7. **ابدأ القراءة من هنا:** `AppointmentFormScreen.js` (`defaultWhen` ثم `pickDate` ثم `save`) → `appointmentService.js` → `reminders.js`.

---

### ٣.١٢ History — سجل الالتزام

1. **الغرض:** ملخص آخر ٧ أيام: نسبة الجرعات المتناولة، إجمالي المياه، عدد القياسات، وعدد القياسات المحتاجة زيارة دكتور، ثم صف لكل يوم.
2. **المسار والملفات:** `/(tabs)/history` → `src/app/(tabs)/history.js` → `src/screens/history/HistoryScreen.js`.
3. **يقرأ/يكتب:**
   - يقرأ فقط: `doseService.fetchLogsBetween` · `waterService.fetchLogsBetween` · `vitalService.fetchBetween`.
   - الجداول: `medication_logs`, `water_logs`, `vital_measurements`.
4. **المكوّنات الفرعية:** `PageHeading` · كارت ملخص محلي · صفوف اليوم.
5. **الحالات:** تحميل (`RefreshControl`) · مفيش بيانات = أرقام صفرية (مش شاشة فاضية) · خطأ Toast.
6. **الأزرار والتنقل:** مفيش أزرار تنقّل. السحب للأسفل = إعادة تحميل.
7. **ابدأ القراءة من هنا:** `HistoryScreen.js` (`loadData` وحلقة الـ ٧ أيام) → `src/lib/dateTime.js` (`isSameDay` و`formatWeekday`) → `vitalsEvaluator.js`.

---

### ٣.١٣ Settings — الإعدادات

1. **الغرض:** خمسة أقسام مرقّمة: الملف الشخصي والأمراض المزمنة، إشعارات الأدوية/المياه/القياس واختبار الإشعار والصوت، أوقات تذكير المياه، هدف المياه اليومي، عن التطبيق وتسجيل الخروج.
2. **المسار والملفات:** `/settings` → `src/app/settings.js` → `src/screens/settings/SettingsScreen.js` + `components/ConditionChips.js` + `components/WaterGoalDialog.js`.
3. **يقرأ/يكتب:**
   - يقرأ: `settingsService.fetchSettings` · البريد والملف الشخصي من `useAuth`.
   - يكتب: `authService.updateConditions` (`profiles`) · `settingsService.updateWaterGoal` / `setMedicationNotifications` / `setWaterNotifications` / `updateWaterTimes` / `setVitalsReminder` / `updateVitalsReminderTime` (`user_settings`).
   - يقرأ `medicationService.fetchMedications` و`fetchSchedules` عند تغيير إشعارات الأدوية.
   - الجداول: `user_settings`, `profiles`, `medications`, `medication_schedules`.
4. **المكوّنات الفرعية:** `PageWrapper` · `ConditionChips` · `SectionNumber` محلي · `SwitchRow` محلي · `WaterGoalDialog` · `AppButton`.
5. **الحالات:** تحميل (`Strings.loading` بدل الشاشة كلها لحد ما الإعدادات توصل) · خطأ Toast · نجاح حفظ الأمراض/الهدف Toast · نجاح حفظ إعدادات الإشعارات صامت مع إعادة جدولة فورية.
6. **الأزرار والتنقل:** شرائح الأمراض + «حفظ الأمراض» · مفاتيح الإشعارات · «جرب إشعار دلوقتي» و«جرّب صوت الدواء» (يحتاجان dev build) · «إضافة وقت»/«×» لأوقات المياه · «تغيير الهدف» → نافذة `WaterGoalDialog` · «تسجيل الخروج» → تأكيد ثم `signOut` وبوابة `AuthGate` بتحوّل للدخول.
7. **ابدأ القراءة من هنا:** `SettingsScreen.js` (تحميل الإعدادات ثم كل `toggle`) → `ConditionChips.js` → `WaterGoalDialog.js` → `settingsService.js` → `reminders.js`.

---

## ٤) الملفات المشتركة

| الملف | الوظيفة | مين يستخدمه |
|---|---|---|
| `src/shared/PageWrapper.js` | غلاف موحد: خلفية ورق الدفتر + Safe Area + تمرير واحد + `PageHeading` | كل الشاشات الرئيسية والفورمات |
| `src/shared/AppButton.js` | الزر الموحد بأربعة أشكال: `primary` / `secondary` / `danger` / `ghost` | كل الشاشات |
| `src/shared/AppTextField.js` | حقل إدخال بعنوان ورسالة خطأ، ودعم كلمة المرور والعين و`multiline` والكتابة الإنجليزية | الدخول والتسجيل والفورمات والإعدادات |
| `src/shared/DoseCard.js` | بطاقة جرعة اليوم مع زرّي «تناولتها/تخطي» وحدود دفتر | الرئيسية |
| `src/shared/MedicationCard.js` | بطاقة دواء: رقم، اسم، جرعة، أوقات، مفتاح تذكير، تعديل/حذف | أدويتي |
| `src/shared/AppointmentCard.js` | بطاقة موعد: تاريخ/وقت، دكتور، تخصص، مكان، شارة حالة، أزرار | المواعيد والرئيسية |
| `src/shared/StatusBadge.js` | شارة صغيرة ملوّنة | `DoseCard` و`AppointmentCard` و`VitalStatusBadge` |
| `src/shared/VitalStatusBadge.js` | شارة مستوى القراءة + كارت نتيجة القياس `VitalResultCard` | صحتي وفورم القياس |
| `src/shared/EmptyState.js` | بطاقة «مفيش بيانات» مع أيقونة وزر اختياري | الرئيسية، الأدوية، المواعيد |
| `src/shared/SectionHeader.js` | عنوان قسم داخل الشاشة + عنصر اختياري على الطرف | الرئيسية، المياه، صحتي، المواعيد |
| `src/shared/WaterProgressCard.js` | إجمالي المياه اليوم وشريط التقدم نحو الهدف | المياه |
| `src/shared/CapsuleLogo.js` | شعار التطبيق | Splash والدخول والتسجيل |
| `src/shared/showMessage.js` | Toast على أندرويد وAlert على غيره | كل الشاشات |

---

## ٥) طبقة الخدمات

| الخدمة | الجداول | أهم العمليات |
|---|---|---|
| `authService.js` | `auth.users` · `profiles` · `user_settings` (عبر Trigger) | `signUp` · `signIn` · `signOut` · `fetchProfile` · `updateConditions` |
| `medicationService.js` | `medications` · `medication_schedules` | `fetchMedications` · `fetchSchedules` · `addMedication` · `updateMedication` · `setActive` · `deleteMedication` |
| `doseService.js` | `medication_logs` | `fetchLogsForDay` · `fetchLogsBetween` · `recordDose` (upsert) |
| `waterService.js` | `water_logs` | `fetchTodayLogs` · `fetchLogsBetween` · `addLog` · `deleteLog` · `subscribeToWaterChanges` |
| `vitalService.js` | `vital_measurements` | `fetchRecent` · `fetchBetween` · `addMeasurement` · `deleteMeasurement` |
| `appointmentService.js` | `appointments` | `fetchAppointments` · `addAppointment` · `updateAppointment` · `setCompleted` · `deleteAppointment` |
| `settingsService.js` | `user_settings` | `fetchSettings` (بينشئ الصف لو ناقص) · تحديث الهدف/الإشعارات/أوقات المياه/تنبيه القياس |

**قاعدة المعمارية:** الشاشات لا تستورد `supabase` مباشرة. كل الوصول للبيانات من `src/services/`، وكل المنطق المشترك من `src/lib/`. الاستثناء الوحيد القديم كان `SettingsScreen` لقراءة البريد، واتشال لصالح `email` من `AuthContext`.

---

## ٦) منطق مشترك لازم تفهمه

| الملف | الفكرة |
|---|---|
| `src/lib/doseHelper.js` | `computeTodayDoses` بيبني جرعات اليوم من الأدوية والمواعيد وسجل اليوم. بيتجاهل الدواء غير المفعّل والموعد غير المفعّل، وحالة الجرعة: `taken` / `skipped` / `late` / `upcoming`. مقارنة `scheduled_at` بتعتمد على تطابق الميلي ثانية مع تاريخ محلي — لا تغيّرها بدون اختبار. |
| `src/lib/conditions.js` | `CONDITIONS` (ضغط/سكر/قلب بأيقوناتها) و`CONDITION_TO_TYPE` (مرض → نوع قياس). |
| `src/lib/vitalsEvaluator.js` | يقيّم قراءة الضغط/السكر/النبض ويرجع `level` و`headline` و`advice` و`needsDoctorVisit` و`isEmergency`. |
| `src/lib/healthAdvice.js` | نصائح مخصصة لكل مرض + نصائح عامة. |
| `src/lib/validators.js` | `required` · `email` · `password` · `numberInRange` · `parseFlexibleInt` (بيتعامل مع الأرقام العربية). |
| `src/lib/dateTime.js` | تنسيقات عربية بـ `Intl` + `friendlyError` لتحويل أخطاء Supabase لرسائل عربية. |
| `src/lib/strings.js` | كل النصوص العربية في مكان واحد. |
| `src/lib/theme.js` | `Colors` و`Spacing` و`Fonts` و`TextStyles`. |
| `src/reminders.js` | جدولة الإشعارات المحلية (أدوية/مياه/قياس/مواعيد) والنطق الصوتي. لا يعمل في Expo Go. |

---

## ٧) ترتيب قراءة مقترح للمشروع كله

1. `src/app/_layout.js` → `src/context/AuthContext.js` → `src/lib/supabase.js`.
2. `src/lib/theme.js` → `src/lib/strings.js` → `src/shared/PageWrapper.js`.
3. `src/services/authService.js` → `LoginScreen`/`RegisterScreen`.
4. `src/lib/doseHelper.js` → `HomeScreen` → `DoseCard`.
5. `medicationService` → `MedicationsScreen` → `MedicationFormScreen`.
6. `waterService` → `WaterScreen` (ولاحظ الـ Realtime).
7. `vitalService` → `HealthScreen` → `MeasurementFormScreen` + `vitalsEvaluator`.
8. `appointmentService` → `AppointmentsScreen` → `AppointmentFormScreen`.
9. `HistoryScreen`.
10. `SettingsScreen` + `reminders.js`.
