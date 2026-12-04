-- ============================================================
-- كبسولة | Kabsoula — ملف 0003: مواعيد الدكاترة + تفعيل الـ Realtime
--
-- نفّذ هذا الملف في SQL Editor داخل لوحة تحكم Supabase
-- **بعد** تنفيذ ملف 0001_initial_schema.sql.
--
-- المحتوى:
-- 1) جدول appointments لمواعيد الكشف (ميزة جديدة في نسخة Flutter)
-- 2) سياسات الحماية RLS له (الدرس 21)
-- 3) تفعيل Supabase Realtime على جداول الأكواب والسجلات (الدرس 24)
-- ============================================================

-- ------------------------------------------------------------
-- 1) جدول المواعيد appointments
-- كل موعد ينتمي لمستخدم واحد (user_id) زي باقي الجداول.
-- appointment_at: تاريخ وساعة الكشف معاً — عشان نجدول
-- تذكير «قبل بيوم» و«قبل بساعة» من نفس القيمة.
-- ------------------------------------------------------------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  doctor_name text not null,
  specialty text not null default '',
  location text not null default '',
  notes text not null default '',
  appointment_at timestamptz not null,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists appointments_user_id_idx
  on public.appointments (user_id, appointment_at);

-- ------------------------------------------------------------
-- 2) RLS — نفس فلسفة باقي الجداول:
-- المستخدم يقرأ ويعدل بياناته فقط، ولا يرى حرفاً من غيره.
-- ------------------------------------------------------------
alter table public.appointments enable row level security;

drop policy if exists "Users can view own appointments" on public.appointments;
create policy "Users can view own appointments"
  on public.appointments for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own appointments" on public.appointments;
create policy "Users can insert own appointments"
  on public.appointments for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own appointments" on public.appointments;
create policy "Users can update own appointments"
  on public.appointments for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own appointments" on public.appointments;
create policy "Users can delete own appointments"
  on public.appointments for delete
  using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 3) تفعيل الـ Realtime (الدرس 24)
-- الستريم في التطبيق بيسمع لهذين الجدولين — لازم يضافوا
-- لـ publication الـ Realtime. الكود ده آمن للتكرار (idempotent):
-- لو الجدول متضاف قبل كده مش هيعمل حاجة.
-- ------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'water_logs'
  ) then
    alter publication supabase_realtime add table public.water_logs;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'medication_logs'
  ) then
    alter publication supabase_realtime add table public.medication_logs;
  end if;
end $$;
