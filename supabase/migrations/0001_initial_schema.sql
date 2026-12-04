-- ============================================================
-- كبسولة | Kabsoula — مخطط قاعدة البيانات الأولي
--
-- نفّذ هذا الملف كاملًا في SQL Editor داخل لوحة تحكم Supabase
-- (أو باستخدام supabase db push إذا كنت تستخدم Supabase CLI).
--
-- الفكرة العامة:
-- - كل جدول يحتوي بيانات خاصة بمستخدم واحد فقط عبر عمود user_id.
-- - policies الـ RLS تضمن أن المستخدم لا يرى ولا يعدل إلا بياناته هو.
-- ============================================================

-- ------------------------------------------------------------
-- 1) جدول الملفات الشخصية profiles
-- مرتبط 1:1 مع جدول auth.users الذي يديره Supabase Auth.
-- id = نفس معرّف المستخدم في نظام المصادقة.
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 2) جدول الأدوية medications
-- كل دواء ينتمي لمستخدم واحد (user_id).
-- is_active يسمح بإيقاف الدواء دون حذفه نهائيًا.
-- ------------------------------------------------------------
create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  dosage text not null default '',
  notes text not null default '',
  start_date date,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists medications_user_id_idx on public.medications (user_id);

-- ------------------------------------------------------------
-- 3) جدول مواعيد الأدوية medication_schedules
-- موعد تذكير واحد لكل صف.
-- repeat_days: مصفوفة أرقام تمثل أيام الأسبوع
-- (1 = الأحد، 2 = الاثنين ... 7 = السبت) — نفس الترقيم الذي
-- تستخدمه مكتبة الإشعارات حتى نبني الجدولة بدون تحويلات.
-- مصفوفة كاملة [1..7] تعني يوميًا.
-- reminder_time بنص 24 ساعة مثل "08:30" لتبسيط التعامل معه في التطبيق.
-- ------------------------------------------------------------
create table if not exists public.medication_schedules (
  id uuid primary key default gen_random_uuid(),
  medication_id uuid not null references public.medications (id) on delete cascade,
  reminder_time text not null check (reminder_time ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  repeat_days int[] not null default '{1,2,3,4,5,6,7}',
  is_enabled boolean not null default true
);

create index if not exists schedules_medication_id_idx on public.medication_schedules (medication_id);

-- ------------------------------------------------------------
-- 4) جدول سجل الأدوية medication_logs
-- يسجل حالة كل جرعة مجدولة:
--   'taken'   = المستخدم سجل أنه تناولها
--   'skipped' = المستخدم سجل أنه تخطاها
-- الجرعات التي لم يسجلها المستخدم "ليست موجودة" في هذا الجدول —
-- وهذا هو تمثيلها: غياب الصف يعني "لم يتم تسجيل حالتها".
-- unique constraint يمنع تسجيل نفس الجرعة (نفس الدواء في نفس الموعد) مرتين.
-- ------------------------------------------------------------
create table if not exists public.medication_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  medication_id uuid not null references public.medications (id) on delete cascade,
  scheduled_at timestamptz not null,
  status text not null check (status in ('taken', 'skipped')),
  recorded_at timestamptz not null default now(),
  unique (medication_id, scheduled_at)
);

create index if not exists logs_user_scheduled_idx on public.medication_logs (user_id, scheduled_at);

-- ------------------------------------------------------------
-- 5) جدول سجل الماء water_logs
-- صف واحد لكل مرة يسجل فيها المستخدم كمية ماء شربها.
-- ------------------------------------------------------------
create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount_ml integer not null check (amount_ml > 0),
  logged_at timestamptz not null default now()
);

create index if not exists water_user_logged_idx on public.water_logs (user_id, logged_at);

-- ------------------------------------------------------------
-- 6) جدول إعدادات المستخدم user_settings
-- صف واحد لكل مستخدم (primary key = user_id).
-- ------------------------------------------------------------
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  daily_water_goal_ml integer not null default 2000 check (daily_water_goal_ml > 0),
  medication_notifications_enabled boolean not null default true,
  water_notifications_enabled boolean not null default true,
  -- أوقات تذكير الماء بنص 24 ساعة مثل {"10:00","16:00"}
  water_reminder_times text[] not null default '{}'
);

-- ============================================================
-- Row Level Security (RLS)
-- نفعّل الحماية على مستوى قاعدة البيانات حتى لو حدث خطأ في الواجهة،
-- لن يستطيع أي مستخدم قراءة أو تعديل بيانات مستخدم آخر.
-- policy الشرط auth.uid() = user_id يعني: "العمود user_id
-- يجب أن يساوي معرّف المستخدم المسجل دخولًا حاليًا".
-- ============================================================

alter table public.profiles enable row level security;
alter table public.medications enable row level security;
alter table public.medication_schedules enable row level security;
alter table public.medication_logs enable row level security;
alter table public.water_logs enable row level security;
alter table public.user_settings enable row level security;

-- profiles: المستخدم يقرأ ويعدل ملفه الشخصي فقط.
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- medications: كل العمليات (قراءة/إضافة/تعديل/حذف) محصورة ببيانات المستخدم.
drop policy if exists "Users can view own medications" on public.medications;
create policy "Users can view own medications"
  on public.medications for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own medications" on public.medications;
create policy "Users can insert own medications"
  on public.medications for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own medications" on public.medications;
create policy "Users can update own medications"
  on public.medications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own medications" on public.medications;
create policy "Users can delete own medications"
  on public.medications for delete
  using (auth.uid() = user_id);

-- medication_schedules: المستخدم يصل لمواعيد دواءه فقط،
-- لذلك نربط الشرط بجدول الأدوية الأب عبر استعلام فرعي.
drop policy if exists "Users can view own schedules" on public.medication_schedules;
create policy "Users can view own schedules"
  on public.medication_schedules for select
  using (
    exists (
      select 1 from public.medications m
      where m.id = medication_id and m.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own schedules" on public.medication_schedules;
create policy "Users can insert own schedules"
  on public.medication_schedules for insert
  with check (
    exists (
      select 1 from public.medications m
      where m.id = medication_id and m.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own schedules" on public.medication_schedules;
create policy "Users can update own schedules"
  on public.medication_schedules for update
  using (
    exists (
      select 1 from public.medications m
      where m.id = medication_id and m.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.medications m
      where m.id = medication_id and m.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own schedules" on public.medication_schedules;
create policy "Users can delete own schedules"
  on public.medication_schedules for delete
  using (
    exists (
      select 1 from public.medications m
      where m.id = medication_id and m.user_id = auth.uid()
    )
  );

-- medication_logs
drop policy if exists "Users can view own logs" on public.medication_logs;
create policy "Users can view own logs"
  on public.medication_logs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own logs" on public.medication_logs;
create policy "Users can insert own logs"
  on public.medication_logs for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own logs" on public.medication_logs;
create policy "Users can update own logs"
  on public.medication_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own logs" on public.medication_logs;
create policy "Users can delete own logs"
  on public.medication_logs for delete
  using (auth.uid() = user_id);

-- water_logs
drop policy if exists "Users can view own water logs" on public.water_logs;
create policy "Users can view own water logs"
  on public.water_logs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own water logs" on public.water_logs;
create policy "Users can insert own water logs"
  on public.water_logs for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own water logs" on public.water_logs;
create policy "Users can delete own water logs"
  on public.water_logs for delete
  using (auth.uid() = user_id);

-- user_settings
drop policy if exists "Users can view own settings" on public.user_settings;
create policy "Users can view own settings"
  on public.user_settings for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own settings" on public.user_settings;
create policy "Users can insert own settings"
  on public.user_settings for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own settings" on public.user_settings;
create policy "Users can update own settings"
  on public.user_settings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================
-- Trigger: عند إنشاء حساب جديد في auth.users،
-- ننشئ له تلقائيًا صفًا في profiles وصفًا في user_settings
-- حتى لا يضطر التطبيق لإنشائهما يدويًا.
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
