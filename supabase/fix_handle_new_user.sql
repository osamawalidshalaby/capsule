-- ============================================================
-- إصلاح: «Database error saving new user» عند إنشاء حساب جديد
--
-- التشخيص: التسجيل في Supabase بيرجع 500 لأن الـ Trigger
-- handle_new_user على جدول auth.users بيفشل — غالبًا فيه
-- trigger قديم متبقي من مشروع Expo القديم (ولي الأمر) على
-- نفس القاعدة.
--
-- نفّذ الملف ده في Supabase Dashboard → SQL Editor (بالترتيب).
-- ============================================================

-- ------------------------------------------------------------
-- 1) فحص: شوف كل الـ triggers الموجودة على auth.users
--    (لو لقيت غير on_auth_user_created من مشروع تاني — ده السبب)
-- ------------------------------------------------------------
select tgname, tgenabled
from pg_trigger
where tgrelid = 'auth.users'::regclass and not tgisinternal;

-- ------------------------------------------------------------
-- 2) مسح أي نسخة قديمة من الـ trigger
-- ------------------------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;

-- ------------------------------------------------------------
-- 3) دالة handle_new_user — النسخة النهائية من migration 0004
--    (بتعمل صف profiles بالاسم والأمراض المزمنة + صف user_settings)
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 4) إعادة إنشاء الـ trigger
-- ------------------------------------------------------------
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 5) اختبر من التطبيق تاني: اعمل حساب جديد — هيشتغل مباشرة
--    (لو لسه بيدي 500، نفّذ استعلام الفحص رقم 1 وابعت نتيجته)
-- ------------------------------------------------------------
