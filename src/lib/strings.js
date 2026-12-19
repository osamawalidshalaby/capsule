// ═══════════════════════════════════════════════════════════
// كل نصوص التطبيق العربية في مكان واحد
//
// منقولة حرفياً من lib/core/constants/app_strings.dart في فلاتر.
// الفايدة: لو حبينا نعدل صياغة، بنعدل هنا بس — مش ندور في كل الشاشات.
// ═══════════════════════════════════════════════════════════

export const Strings = {
  // ── عام ──
  appName: 'كبسولة',
  appTagline: 'رفيقك اليومي للالتزام بالأدوية وشرب الماء',
  cancel: 'إلغاء',
  save: 'حفظ',
  delete: 'حذف',
  confirmDelete: 'تأكيد الحذف',
  ok: 'تمام',
  loading: 'جاري التحميل...',
  deleteItemQuestion: 'هل أنت متأكد من الحذف؟',

  // ── تسجيل الدخول ──
  loginTitle: 'أهلاً بعودتك',
  loginSubtitle: 'سجل دخولك لتتابع أدويتك ومواعيدك',
  emailLabel: 'البريد الإلكتروني',
  passwordLabel: 'كلمة المرور',
  loginButton: 'تسجيل الدخول',
  noAccount: 'معندكش حساب؟',
  createAccount: 'اعمل حساب جديد',

  // ── إنشاء الحساب ──
  registerTitle: 'حساب جديد',
  registerSubtitle: 'دقايق وتكون جاهز تبدأ التزامك',
  fullNameLabel: 'الاسم',
  registerButton: 'إنشاء الحساب',
  haveAccount: 'عندك حساب بالفعل؟',
  backToLogin: 'سجل دخولك',
  confirmSignupEmail:
    'افتح رسالة التأكيد في بريدك واضغط على الرابط، وبعدها سجّل دخولك.',

  // ── الشاشة الرئيسية ──
  goodMorning: 'صباح الخير',
  goodEvening: 'مساء الخير',
  todayDoses: 'جرعات النهاردة',
  nextAppointment: 'أقرب موعد دكتور',
  noUpcomingAppointment: 'مفيش مواعيد قريبة',
  homeTab: 'الرئيسية',
  medicationsTab: 'أدويتي',
  waterTab: 'المياه',
  appointmentsTab: 'المواعيد',
  healthTab: 'صحتي',
  historyTab: 'السجل',

  // ── الجرعات ──
  doseTaken: 'تم تناولها',
  doseSkipped: 'تم تخطيها',
  doseLate: 'متأخرة',
  doseUpcoming: 'قادمة',
  allDosesTaken: 'التزمت بكل جرعات النهاردة 👏',

  // ── الأدوية ──
  myMedications: 'أدويتي',
  addMedication: 'إضافة دواء',
  editMedication: 'تعديل الدواء',
  medicationNameLabel: 'اسم الدواء',
  medicationNameHint: 'مثال: أوجمنتين 1g',
  dosageLabel: 'الجرعة',
  dosageHint: 'مثال: قرص بعد الأكل',
  notesLabel: 'ملاحظات',
  notesHint: 'أي تعليمات من الدكتور (اختياري)',
  doseTimes: 'مواعيد الجرعات',
  addTime: 'إضافة وقت',
  medicationEmptyTitle: 'مفيش أدوية لسه',
  medicationEmptyMessage:
    'دوس زرار الإضافة وسجل أول دواء، واحنا هنذكرك بجرعاته في ميعادها.',
  deleteMedicationQuestion: 'هتمسح الدواء وكل تذكيراته نهائياً، متأكد؟',

  // ── المياه ──
  waterTracker: 'تتبع المياه',
  cup250: 'كوب 250ml',
  cup500: 'زجاجة 500ml',
  waterGoalReached: 'وصلت لهدف المياه النهاردة 🎉',
  waterEmptyMessage: 'لسه مفيش أكواب النهاردة — ابدأ بكوب دلوقتي!',

  // ── المواعيد ──
  myAppointments: 'مواعيد الدكاترة',
  upcomingAppointments: 'المواعيد القادمة',
  completedAppointments: 'مواعيد اتكملت',
  addAppointment: 'موعد جديد',
  editAppointment: 'تعديل الموعد',
  doctorNameLabel: 'اسم الدكتور',
  doctorNameHint: 'مثال: د. أحمد سيد',
  specialtyLabel: 'التخصص',
  specialtyHint: 'مثال: باطنة',
  locationLabel: 'مكان الكشف',
  locationHint: 'مثال: عيادة مدينة نصر',
  appointmentDateLabel: 'تاريخ الموعد',
  appointmentTimeLabel: 'ساعة الموعد',
  appointmentCompleted: 'تم الكشف',
  appointmentNotesLabel: 'ملاحظات الموعد',
  appointmentEmptyTitle: 'مفيش مواعيد قريبة',
  appointmentEmptyMessage:
    'سجل مواعيد الكشف وهنذكرك قبلها بكفاية تقدر تستعد.',
  deleteAppointmentQuestion: 'هتمسح الموعد نهائياً، متأكد؟',

  // ── السجل ──
  historyTitle: 'سجل الالتزام',
  historyIntro: 'ملخص آخر ٧ أيام من الجرعات والمياه والقياسات.',
  historyEmptyMessage: 'لسه مفيش سجل — بيانات الأيام الجاية هتظهر هنا.',

  // ── الإعدادات ──
  settingsTitle: 'الإعدادات',
  settingsEyebrow: 'دفتر الضبط',
  notificationsSection: 'الإشعارات',
  notificationPermissionLabel: 'صلاحية الإشعارات',
  notificationPermissionGranted: 'مفعّلة',
  notificationPermissionDenied: 'مقفولة',
  notificationPermissionNeededTitle: 'الإشعارات مقفولة',
  notificationPermissionNeededBody:
    'عشان توصلك تذكيرات الأدوية والمياه، لازم تسمح لكبسولة بالإشعارات. اضغط «فتح الإعدادات» وفعّل الإشعارات.',
  notificationEnabledToast: 'تم تفعيل الإشعارات ✅',
  openSettings: 'فتح الإعدادات',
  openTtsSettings: 'إعدادات الصوت',
  exactAlarmLabel: 'التنبيهات الدقيقة',
  exactAlarmNeededTitle: 'فعّل التنبيهات الدقيقة',
  exactAlarmNeededBody:
    'عشان يوصلك التذكير في ميعاده بالظبط من غير تأخير، اسمح لكبسولة بالتنبيهات الدقيقة من الإعدادات.',
  exactAlarmEnabledToast: 'تم تفعيل التنبيهات الدقيقة',
  testNotificationSent: 'تم إرسال الإشعار التجريبي ✅',
  testNotificationFailedTitle: 'تعذّر إرسال الإشعار',
  testNotificationFailedBody:
    'حصلت مشكلة وإحنا بنبعت الإشعار التجريبي. جرّب تاني، ولو فضلت المشكلة اقفل التطبيق وافتحه من جديد.',
  testSpeechFailedTitle: 'الصوت مش شغال',
  testSpeechFailedBody:
    'تعذّر تشغيل النطق الصوتي. تأكد إن صوت الوسائط مفتوح، وإن محرك النطق العربي (Google Text-to-Speech) متثبت ومحدّث على الموبايل.',
  medicationNotificationsLabel: 'تذكير الأدوية',
  medicationNotificationsDesc: 'إشعار في ميعاد كل جرعة',
  waterNotificationsLabel: 'تذكير المياه',
  waterNotificationsDesc: 'إشعارات دورية على مدار اليوم',
  waterTimesLabel: 'أوقات تذكير المياه',
  waterTimesDesc: 'أضف أو امسح أوقات التذكير اليومية',
  waterGoalLabel: 'هدف المياه اليومي',
  waterGoalUnit: 'مل',
  editWaterGoal: 'تغيير الهدف',
  logout: 'تسجيل الخروج',
  logoutQuestion: 'متأكد إنك عايز تخرج؟',
  aboutSection: 'عن التطبيق',
  aboutText:
    'كبسولة — مشروع يساعد كبار السن والمرضى على التزام الأدوية والمياه ومواعيد الدكاترة.',

  // ── صحتي (القياسات والأمراض المزمنة) ──
  healthTitle: 'صحتي',
  healthEyebrow: 'دفتر صحتي / القياسات',
  healthIntro:
    'سجل قراءات الضغط والسكر والنبض، واحنا نقولك القراءة طبيعية ولا عالية ولا واطية، وهل محتاج زيارة دكتور.',
  latestReadings: 'آخر قياساتك',
  addMeasurement: 'سجّل قياس جديد',
  healthWeekSection: 'قياسات آخر ٧ أيام',
  vitalTypePulse: 'النبض',
  noMeasurementsHint:
    'لسه مفيش قياسات — دوس «سجّل قياس جديد» وسجل أول قراءة.',
  visitDoctorBadge: 'محتاج زيارة دكتور',
  emergencyBadge: 'روح الطوارئ حالاً',

  // ── الأمراض المزمنة (التسجيل والإعدادات) ──
  conditionsSection: 'أمراضك المزمنة',
  conditionsSignupTitle: 'أمراض مزمنة عندك؟',
  conditionsSignupHint:
    'اختار اللي عندك (تقدر تختار أكتر من واحدة) — بنظبط القياسات والنصايح على أساسها، وتقدر تغيرها بعدين من الإعدادات.',
  conditionBp: 'ضغط الدم',
  conditionSugar: 'السكري',
  conditionHeart: 'القلب',
  noConditionsHint:
    'مفيش أمراض مسجلة — سجلها من الإعدادات وهنظبط لك القياسات والنصايح المناسبة.',
  saveConditions: 'حفظ الأمراض',
  successConditionsSaved: 'تسجلت أمراضك وتحدّثت القياسات والنصايح 💙',

  // ── نموذج القياس ──
  measurementTitle: 'قياس جديد',
  measurementIntro:
    'اكتب القراءة زي ما ظهرت على الجهاز، واحنا نقولك معناها.',
  measurementTimeLabel: 'وقت القياس',
  measurementNoteLabel: 'ملاحظة',
  measurementNoteHint: 'مثال: بعد الدواء أو بعد مشية (اختياري)',
  bpSystolicLabel: 'الانقباضي — الرقم الكبير',
  bpDiastolicLabel: 'الانبساطي — الرقم الصغير',
  sugarValueLabel: 'قراءة السكر mg/dL',
  sugarFasting: 'صايم',
  sugarRandom: 'عشوائي',
  sugarContextHint:
    'لو قست والوقت عدى على ٨ ساعات من غير أكل اختار «صايم».',
  pulseValueLabel: 'النبض — نبضة في الدقيقة',
  saveMeasurement: 'حفظ القياس',
  successMeasurementSaved: 'تسجل القياس 💙',

  // ── نتيجة تقييم القراءة ──
  vitalNormal: 'طبيعي',
  vitalSlightlyHigh: 'مرتفعة شوية',
  vitalHigh: 'عالية',
  vitalCritical: 'عالية جدًا',
  vitalLow: 'واطية',
  vitalLowCritical: 'واطية جدًا',
  measureAgainHint:
    'كرر القياس بعد راحة ٥ دقايق قبل ما تحكم على القراءة.',

  // ── تنبيه القياس اليومي ──
  vitalsReminderLabel: 'تنبيه القياس اليومي',
  vitalsReminderDesc: 'إشعار يومي بيفتكرك تسجل قياساتك',
  vitalsTimeLabel: 'وقت تنبيه القياس',
  notificationVitalsTitle: 'وقت قياس صحتك 💙',

  // ── النصايح ──
  adviceSection: 'نصايح لمرضك',
  adviceGeneral: 'نصايح عامة صحية',
  adviceDisclaimer:
    'دي نصايح إرشادية عامة ومش بديل عن رأي الدكتور — لو حسّت بحاجة غريبة اتصل بدكتورك على طول.',

  // ── رسائل الأخطاء الودودة ──
  errorGeneric: 'حصلت مشكلة غير متوقعة، جرب تاني.',
  errorNetwork: 'فيه مشكلة في الاتصال بالإنترنت.',
  errorLoginWrong: 'البريد أو كلمة المرور مش صحيحة.',
  errorEmailExists: 'البريد ده مسجل قبل كده — جرب تسجل دخول.',
  errorWeakPassword: 'كلمة المرور ضعيفة — استخدم 6 حروف وأرقام على الأقل.',
  errorInvalidEmail:
    'البريد ده مش مقبول. راجع العنوان أو جرّب بريد تاني تقدر تفتحه.',
  successSaved: 'تم الحفظ',
  successDeleted: 'تم الحذف',
  successMarkedTaken: 'تسجلنا الجرعة كمتناولة 💊',
  successMarkedSkipped: 'تم تسجيل تخطي الجرعة',

  // ── رسائل تقييم القياسات (المقيّم الطبي المبسط) ──
  bpNormalHeadline: 'ضغطك طبيعي 👌',
  bpNormalAdvice: 'كمّل على نفس النظام: الدوا في ميعاده وأقل من الملح.',
  bpSlightlyHighHeadline: 'ضغطك مرتفع شوية',
  bpSlightlyHighAdvice: 'اقعد ارتاح ٥ دقايق وكرر القياس، وأقل من الملح والكافيين النهاردة.',
  bpHighHeadline: 'ضغطك عالي',
  bpHighAdvice: 'كرر القياس بعد راحة، ولو فضل عالي احجز زيارة للدكتور ما توقفش دواك من نفسك.',
  bpCriticalHeadline: 'ضغطك عالي جدًا',
  bpCriticalAdvice: 'متستناش — روح أقرب طوارئ حالاً، وياك علبة أدويتك.',
  bpLowHeadline: 'ضغطك واطي',
  bpLowAdvice: 'اقعد أو اتمدد وشرب مية وكرر القياس — لو حسّت بدوخة أو خمول اتصل بدكتورك.',
  sugarNormalHeadline: 'سكرك طبيعي 👌',
  sugarNormalAdvice: 'التزم بدواك وحميتك وكمّل على نفس النظام.',
  sugarSlightlyHighHeadline: 'سكرك مرتفع شوية',
  sugarSlightlyHighAdvice: 'قلل السكريات والنشويات النهاردة وامشِ نص ساعة، وكرر القياس.',
  sugarHighHeadline: 'سكرك عالي',
  sugarHighAdvice: 'التزم بدواك وحميتك، ولو القراءة دي تكررت احجز زيارة للدكتور.',
  sugarCriticalHeadline: 'سكرك عالي جدًا',
  sugarCriticalAdvice: 'اتصل بدكتورك حالاً — ولو حسّت بعطش شديد أو خمول روح الطوارئ.',
  sugarLowHeadline: 'سكرك واطي',
  sugarLowAdvice: 'اتناول حاجة سكرية حالاً (عصير أو ٣ تمرات) وقيس تاني بعد ربع ساعة.',
  sugarLowCriticalHeadline: 'سكرك واطي جدًا — خطورة',
  sugarLowCriticalAdvice: 'اتناول سكر سائل حالاً ولو مفضلش التحسن روح الطوارئ فوراً.',
  pulseNormalHeadline: 'نبضك طبيعي 👌',
  pulseNormalAdvice: 'كمّل على نفس النظام والريشة.',
  pulseSlightlyHighHeadline: 'نبضك سريع شوية',
  pulseSlightlyHighAdvice: 'ارتاح شوية وقيس تاني — القهوة والتوتر بيزودوا النبض.',
  pulseHighHeadline: 'نبضك سريع',
  pulseHighAdvice: 'كرر القياس وأنت مرتاح، ولو فضل سريع احجز زيارة للدكتور.',
  pulseCriticalHeadline: 'نبضك سريع جدًا',
  pulseCriticalAdvice: 'لو حسّت بضيق نفس أو دوخة روح الطوارئ حالاً، واتصل بدكتورك.',
  pulseLowHeadline: 'نبضك بطيء شوية',
  pulseLowAdvice: 'لو بتحس بإعياء أو دوخة اتصل بدكتورك، ولو متعود رياضة ده شئ عادي.',
  pulseLowCriticalHeadline: 'نبضك بطيء جدًا',
  pulseLowCriticalAdvice: 'روح الطوارئ حالاً — خصوصاً لو حسّت بإعياء أو دوخة.',

  // ── الإشعارات المجدولة (نصوص الإشعار نفسه) ──
  notificationMedicationTitle: 'وقت الدواء 💊',
  notificationWaterTitle: 'وقت شرب المياه 💧',
  notificationAppointmentTitle: 'تذكير بموعد دكتور 🩺',
  notificationVitalsBody:
    'دقيقتين بس — قيس ضغطك أو سكرك أو نبضك وسجلها في كبسولة.',
  notificationTestSpeech: 'ده اختبار صوت تذكير الدواء من كبسولة.',
};
