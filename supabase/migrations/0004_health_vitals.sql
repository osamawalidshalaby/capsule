-- ============================================================
-- كبسولة | Kabsoula — الترحيل الرابع: ميزات الصحة المزمنة
--
-- نفّذ هذا الملف في SQL Editor داخل لوحة تحكم Supabase
-- (بعد ملفي 0001 و 0003).
--
-- الفكرة العامة:
-- - عمود chronic_conditions في profiles يسجل أمراض المستخدم المزمنة
--   وقت التسجيل (bp = ضغط، sugar = سكري، heart = قلب) — أو مزيّدين مع بعض.
-- - جدول vital_measurements يحفظ كل قراءة قياس (ضغط / سكر / نبض).
-- - عمودان جداد في user_settings لتنبيه القياس اليومي.
-- - نفس نمط الحماية: user_id + policies الـ RLS لكل مستخدم بياناته هو بس.
-- ============================================================

-- ------------------------------------------------------------
-- 1) أمراض المستخدم المزمنة — عمود جديد في profiles
-- مصفوفة نصوص فاضية افتراضياً {} تعني «مفيش أمراض مسجلة».
-- القيم الممكنة: 'bp' | 'sugar' | 'heart' — وممكن أكتر من قيمة مع بعض.
-- ------------------------------------------------------------
alter table public.profiles
  add column if not exists chronic_conditions text[] not null default '{}';

-- ------------------------------------------------------------
-- 2) جدول القياسات vital_measurements
-- صف واحد لكل قراءة، والأنواع الثلاثة في جدول واحد بعمود type:
--   type = 'bp'    → نستخدم systolic و diastolic (الانقباضي والانبساطي)
--   type = 'sugar' → نستخدم value + context ('fasting' صايم | 'random' عشوائي)
--   type = 'pulse' → نستخدم value
-- الـ check constraints تمنع أي قيمة مستحيلة طبياً قبل ما توصل للتطبيق،
-- والأعمدة اللي مش محتاجها النوع تقدر تبقى null.
-- ------------------------------------------------------------
create table if not exists public.vital_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('bp', 'sugar', 'pulse')),
  systolic integer check (systolic is null or systolic between 60 and 300),
  diastolic integer check (diastolic is null or diastolic between 30 and 200),
  value numeric check (value is null or value > 0),
  context text check (context is null or context in ('fasting', 'random')),
  note text not null default '',
  measured_at timestamptz not null default now(),
  check (
    (type = 'bp' and systolic is not null and diastolic is not null) or
    (type in ('sugar', 'pulse') and value is not null)
  )
);

create index if not exists vitals_user_measured_idx
  on public.vital_measurements (user_id, measured_at);

-- ------------------------------------------------------------
-- 3) عمودا تنبيه القياس اليومي في user_settings
-- ------------------------------------------------------------
alter table public.user_settings
  add column if not exists vitals_reminder_enabled boolean not null default true;
alter table public.user_settings
  add column if not exists vitals_reminder_time text not null default '08:00';

-- ============================================================
-- Row Level Security — نفس نمط جدول water_logs بالظبط:
-- المستخدم يقرأ ويضيف ويحذف قراءاته هو فقط.
-- ============================================================
alter table public.vital_measurements enable row level security;

drop policy if exists "Users can view own vitals" on public.vital_measurements;
create policy "Users can view own vitals"
  on public.vital_measurements for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own vitals" on public.vital_measurements;
create policy "Users can insert own vitals"
  on public.vital_measurements for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own vitals" on public.vital_measurements;
create policy "Users can delete own vitals"
  on public.vital_measurements for delete
  using (auth.uid() = user_id);

-- ============================================================
-- تحديث Trigger التسجيل — نفس دالة handle_new_user من ملف 0001
-- مع إضافة سطر واحد: قراءة الأمراض المزمنة من الـ metadata
-- اللي التطبيق بيبعتها وقت إنشاء الحساب.
-- (create or replace تحدّث الدالة بدون ما تكسر أي بيانات موجودة)
-- ============================================================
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
      -- metadata فيها مصفوفة JSON زي ["bp","sugar"] — نحولها لمصفوفة Postgres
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
