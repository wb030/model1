-- =====================================================================
-- 실험 설계 및 추론 도우미 · Supabase 데이터베이스 설정
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여 넣고 Run
-- =====================================================================

-- 1) 사용자 프로필 (학번 · 닉네임 · 역할)
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  student_id  text,
  nickname    text,
  role        text not null default 'student' check (role in ('student','teacher')),
  created_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- 가입하면 프로필 행을 자동으로 만든다
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 교사 여부 확인 함수
create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'teacher');
$$;

drop policy if exists "profiles: 본인 또는 교사 읽기" on public.profiles;
create policy "profiles: 본인 또는 교사 읽기" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_teacher());
drop policy if exists "profiles: 본인 수정" on public.profiles;
create policy "profiles: 본인 수정" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- 학생은 학번·닉네임만 바꿀 수 있다 (역할 role 은 못 바꿈)
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (student_id, nickname) on public.profiles to authenticated;

-- 2) 설계 클리닉 제출 기록 (구글 시트를 대신함)
create table if not exists public.design_rounds (
  id               bigint generated always as identity primary key,
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id       text,
  nickname         text,
  project_id       text not null,
  round            int  not null,
  topic            text, purpose text, hypothesis text,
  independent_var  text, dependent_var text, controlled_vars text,
  groups           text, materials text, procedure text, results text, note text,
  completion       int,
  mode             text,
  record           jsonb,
  created_at       timestamptz not null default now()
);
create index if not exists design_rounds_user_idx on public.design_rounds (user_id, created_at desc);
alter table public.design_rounds enable row level security;

-- 학번·닉네임은 프로필에서 자동으로 채운다 (학생이 임의로 못 바꿈)
create or replace function public.fill_round_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.user_id := auth.uid();
  select p.student_id, p.nickname into new.student_id, new.nickname
    from public.profiles p where p.id = auth.uid();
  return new;
end; $$;
drop trigger if exists design_rounds_owner on public.design_rounds;
create trigger design_rounds_owner before insert on public.design_rounds
  for each row execute function public.fill_round_owner();

drop policy if exists "rounds: 본인 추가" on public.design_rounds;
create policy "rounds: 본인 추가" on public.design_rounds
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "rounds: 본인 또는 교사 읽기" on public.design_rounds;
create policy "rounds: 본인 또는 교사 읽기" on public.design_rounds
  for select to authenticated using (user_id = auth.uid() or public.is_teacher());
grant select, insert on public.design_rounds to authenticated;

-- 3) 앱 설정 (실험 공개 목록) : 누구나 읽고, 교사만 저장
create table if not exists public.app_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);
alter table public.app_settings enable row level security;
drop policy if exists "settings: 모두 읽기" on public.app_settings;
create policy "settings: 모두 읽기" on public.app_settings for select to anon, authenticated using (true);
drop policy if exists "settings: 교사 추가" on public.app_settings;
create policy "settings: 교사 추가" on public.app_settings for insert to authenticated with check (public.is_teacher());
drop policy if exists "settings: 교사 수정" on public.app_settings;
create policy "settings: 교사 수정" on public.app_settings for update to authenticated using (public.is_teacher()) with check (public.is_teacher());
grant select on public.app_settings to anon, authenticated;
grant insert, update on public.app_settings to authenticated;

-- =====================================================================
-- (가입을 마친 뒤 따로 실행) 내 계정을 교사로 지정하기
--   아래 이메일을 내 가입 이메일로 바꾸고, 이 두 줄만 선택해서 Run
-- update public.profiles set role = 'teacher' where email = 'oo3879@gmail.com';
-- select email, student_id, nickname, role from public.profiles;
-- =====================================================================
