-- =====================================================================
-- PT 회원 관리 앱 · Supabase 데이터베이스 설치
-- Supabase 대시보드 → SQL Editor → New query 에 이 파일 전체를 붙여넣고 Run.
-- 맨 아래 결과 창에 '관리자 가입 코드'가 나와요. 그 코드로 앱에서 가입하면 관리자가 돼요.
-- 여러 번 실행해도 안전해요 (입력한 회원·수업 기록은 지워지지 않아요).
-- =====================================================================

-- ---------- 테이블 ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'pending' check (role in ('admin','trainer','member','pending')),
  trainer_id text,
  member_id text,
  notify jsonb not null default '{"before":true,"same":true}'::jsonb,
  consent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.trainers (
  id text primary key,
  user_id uuid unique references auth.users(id) on delete set null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 트레이너 초대 코드는 관리자만 볼 수 있게 따로 보관
create table if not exists public.trainer_invites (
  trainer_id text primary key references public.trainers(id) on delete cascade,
  code text unique not null
);

create table if not exists public.members (
  id text primary key,
  trainer_id text references public.trainers(id),
  invite_code text unique,
  user_id uuid unique references auth.users(id) on delete set null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id text primary key,
  member_id text not null references public.members(id) on delete cascade,
  trainer_id text,
  data jsonb not null default '{}'::jsonb,
  starts_at timestamptz,
  status text,
  reminded_before boolean not null default false,
  reminded_same boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists sessions_member_idx on public.sessions(member_id);
create index if not exists sessions_starts_idx on public.sessions(starts_at) where status = 'planned';

do $$
declare t text;
begin
  foreach t in array array['meals','personal','plans','inbody','photos'] loop
    execute format('create table if not exists public.%I (
      id text primary key,
      member_id text not null references public.members(id) on delete cascade,
      data jsonb not null default ''{}''::jsonb,
      updated_at timestamptz not null default now())', t);
    execute format('create index if not exists %I on public.%I(member_id)', t||'_member_idx', t);
  end loop;
end $$;

-- 결제(매출) 기록: 트레이너가 등록 → 관리자가 확인. 회원은 볼 수 없어요.
create table if not exists public.payments (
  id text primary key,
  member_id text references public.members(id) on delete set null,
  trainer_id text,
  status text not null default 'pending' check (status in ('pending','confirmed')),
  data jsonb not null default '{}'::jsonb,
  confirmed_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists payments_trainer_idx on public.payments(trainer_id);
create index if not exists payments_member_idx on public.payments(member_id);

-- 트레이너 정산 방식(트레이너별)과 월별 지급 확정 기록. 관리자만 쓰고, 트레이너는 본인 것만 봐요.
create table if not exists public.trainer_pay (
  trainer_id text primary key references public.trainers(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.settlements (
  id text primary key,
  trainer_id text,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.notices   (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.exercises (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.settings  (key text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  keys jsonb not null,
  created_at timestamptz not null default now()
);

-- 서버만 쓰는 비밀 값 (알림 키, 관리자 가입 코드). 앱에서는 누구도 볼 수 없어요.
create table if not exists public.app_secrets (key text primary key, value text not null, updated_at timestamptz not null default now());

-- ---------- 앱이 표를 쓸 수 있는 기본 권한 ----------
-- (최근 Supabase 프로젝트는 새 표에 권한을 자동으로 주지 않을 수 있어서 직접 넣어요)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
-- 알림 함수(서버 전용 계정)가 표를 읽고 쓸 수 있게
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;

-- ---------- 권한 확인 함수 ----------
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.my_trainer_id() returns text
language sql stable security definer set search_path = public as
$$ select trainer_id from public.profiles where id = auth.uid() $$;

create or replace function public.my_member_id() returns text
language sql stable security definer set search_path = public as
$$ select member_id from public.profiles where id = auth.uid() $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select role in ('admin','trainer') from public.profiles where id = auth.uid()), false) $$;

-- 관리자: 모든 회원 / 트레이너: 담당 회원 / 회원: 본인
create or replace function public.can_see_member(mid text) returns boolean
language sql stable security definer set search_path = public as
$$
  select case public.my_role()
    when 'admin' then true
    when 'trainer' then exists (select 1 from public.members m where m.id = mid and m.trainer_id = public.my_trainer_id())
    when 'member' then mid = public.my_member_id()
    else false end
$$;

-- ---------- 결제 확인은 관리자만 (트레이너가 보낸 상태값은 무시) ----------
create or replace function public.payments_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(public.my_role(), '') <> 'admin' then
    if tg_op = 'INSERT' then new.status := 'pending'; else new.status := old.status; end if;
  end if;
  if new.status = 'confirmed' and (tg_op = 'INSERT' or old.status <> 'confirmed') then new.confirmed_at := now(); end if;
  if new.status = 'pending' then new.confirmed_at := null; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists payments_guard on public.payments;
create trigger payments_guard before insert or update on public.payments
  for each row execute function public.payments_guard();

-- 트레이너 퇴사 처리: 로그인은 되지만 아무것도 볼 수 없게 하고, 초대 코드도 없애요
create or replace function public.deactivate_trainer(p_tid text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role() <> 'admin' then return 'forbidden'; end if;
  update public.profiles set role = 'pending', trainer_id = null where trainer_id = p_tid;
  update public.trainers set user_id = null where id = p_tid;
  delete from public.trainer_invites where trainer_id = p_tid;
  return 'ok';
end $$;
grant execute on function public.deactivate_trainer(text) to authenticated;

-- ---------- 수업 시작 시각 계산 (알림용, 한국 시간 기준) ----------
create or replace function public.sessions_derive() returns trigger
language plpgsql as $$
declare ts timestamptz;
begin
  begin
    ts := ((new.data->>'date') || ' ' || (new.data->>'time'))::timestamp at time zone 'Asia/Seoul';
  exception when others then ts := null;
  end;
  if tg_op = 'UPDATE' and ts is distinct from old.starts_at then
    new.reminded_before := false;
    new.reminded_same := false;
  end if;
  new.starts_at := ts;
  new.status := new.data->>'status';
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists sessions_derive on public.sessions;
create trigger sessions_derive before insert or update on public.sessions
  for each row execute function public.sessions_derive();

-- ---------- 가입 처리: 초대 코드로 트레이너/회원 계정 연결 ----------
drop function if exists public.link_invite(uuid, text);
drop function if exists public.check_invite(text);
drop function if exists public.claim_invite(text);
create or replace function public.link_invite(uid uuid, p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare c text := upper(trim(coalesce(p_code,'')));
declare tid text; declare mid text;
begin
  if c = '' then return 'none'; end if;
  update public.trainers set user_id = uid
   where id = (select i.trainer_id from public.trainer_invites i where i.code = c) and user_id is null
   returning id into tid;
  if tid is not null then
    update public.profiles set role = 'trainer', trainer_id = tid where id = uid;
    return 'trainer';
  end if;
  update public.members m set user_id = uid where m.invite_code = c and m.user_id is null returning m.id into mid;
  if mid is not null then
    update public.profiles set role = 'member', member_id = mid where id = uid;
    return 'member';
  end if;
  -- 관리자가 아직 없을 때만, 설치할 때 나온 관리자 가입 코드로 첫 관리자가 될 수 있어요 (한 번 쓰면 사라져요)
  if not exists (select 1 from public.profiles where role = 'admin') then
    delete from public.app_secrets where key = 'admin_code' and value = c;
    if found then
      update public.profiles set role = 'admin', trainer_id = null, member_id = null where id = uid;
      return 'admin';
    end if;
  end if;
  return 'invalid';
end $$;
revoke all on function public.link_invite(uuid, text) from public, anon, authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, consent_at)
  values (new.id, new.email, case when (new.raw_user_meta_data->>'consent') = 'true' then now() end)
  on conflict (id) do nothing;
  perform public.link_invite(new.id, new.raw_user_meta_data->>'invite_code');
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 가입 전에 코드 확인 (로그인 전에도 호출 가능, 이름만 알려줌)
create or replace function public.check_invite(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select jsonb_build_object('kind','trainer','name', t.data->>'name') from public.trainers t join public.trainer_invites i on i.trainer_id = t.id where i.code = upper(trim(p_code)) and t.user_id is null),
    (select jsonb_build_object('kind','member','name', m.data->>'name') from public.members m where m.invite_code = upper(trim(p_code)) and m.user_id is null),
    (select jsonb_build_object('kind','admin','name','') from public.app_secrets s where s.key = 'admin_code' and s.value = upper(trim(p_code)) and not exists (select 1 from public.profiles where role = 'admin')),
    jsonb_build_object('kind','invalid'))
$$;
grant execute on function public.check_invite(text) to anon, authenticated;

-- 로그인한 뒤 코드 연결 (가입할 때 코드를 안 넣었거나 잘못 넣은 경우)
create or replace function public.claim_invite(p_code text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return 'invalid'; end if;
  if (select role from public.profiles where id = auth.uid()) <> 'pending' then return 'already'; end if;
  return public.link_invite(auth.uid(), p_code);
end $$;
grant execute on function public.claim_invite(text) to authenticated;

-- 관리자 지정 (SQL Editor에서만 실행: select public.make_admin('이메일');)
create or replace function public.make_admin(user_email text) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(user_email);
  if uid is null then return '그 이메일로 가입한 계정이 없어요'; end if;
  insert into public.profiles (id, email) values (uid, user_email) on conflict (id) do nothing;
  update public.profiles set role = 'admin', trainer_id = null, member_id = null where id = uid;
  return '관리자로 지정했어요';
end $$;
revoke all on function public.make_admin(text) from public, anon, authenticated;

-- ---------- 행 단위 보안 (RLS) ----------
alter table public.profiles enable row level security;
alter table public.trainers enable row level security;
alter table public.trainer_invites enable row level security;
alter table public.members enable row level security;
alter table public.sessions enable row level security;
alter table public.payments enable row level security;
alter table public.trainer_pay enable row level security;
alter table public.settlements enable row level security;
alter table public.meals enable row level security;
alter table public.personal enable row level security;
alter table public.plans enable row level security;
alter table public.inbody enable row level security;
alter table public.photos enable row level security;
alter table public.notices enable row level security;
alter table public.exercises enable row level security;
alter table public.settings enable row level security;
alter table public.push_subscriptions enable row level security;

do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' and policyname like 'gym_%' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- profiles: 본인 것만 보고, 알림 설정만 바꿀 수 있어요 (역할은 못 바꿈)
create policy gym_profiles_sel on public.profiles for select to authenticated using (id = auth.uid() or public.my_role() = 'admin');
create policy gym_profiles_upd on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (notify) on public.profiles to authenticated;

-- trainers: 모두 이름을 볼 수 있고, 관리자만 추가·수정
create policy gym_trainers_sel on public.trainers for select to authenticated using (public.my_role() in ('admin','trainer','member'));
create or replace function public.admin_trainer_codes() returns table(id text, invite_code text, joined boolean)
language sql stable security definer set search_path = public as
$$ select t.id, i.code, t.user_id is not null from public.trainers t left join public.trainer_invites i on i.trainer_id = t.id where public.my_role() = 'admin' $$;
grant execute on function public.admin_trainer_codes() to authenticated;
create policy gym_invites_admin on public.trainer_invites for all to authenticated using (public.my_role() = 'admin') with check (public.my_role() = 'admin');
create policy gym_trainers_ins on public.trainers for insert to authenticated with check (public.my_role() = 'admin');
create policy gym_trainers_upd on public.trainers for update to authenticated using (public.my_role() = 'admin') with check (public.my_role() = 'admin');
create policy gym_trainers_del on public.trainers for delete to authenticated using (public.my_role() = 'admin');
revoke update on public.trainers from authenticated;
grant update (id, data, updated_at) on public.trainers to authenticated;

-- members
create policy gym_members_sel on public.members for select to authenticated using (
  public.my_role() = 'admin'
  or (public.my_role() = 'trainer' and trainer_id = public.my_trainer_id())
  or (public.my_role() = 'member' and id = public.my_member_id()));
create policy gym_members_ins on public.members for insert to authenticated
  with check (public.my_role() = 'admin' or (public.my_role() = 'trainer' and trainer_id = public.my_trainer_id()));
create policy gym_members_upd on public.members for update to authenticated
  using (public.my_role() = 'admin' or (public.my_role() = 'trainer' and trainer_id = public.my_trainer_id()))
  with check (public.my_role() = 'admin' or (public.my_role() = 'trainer' and trainer_id = public.my_trainer_id()));
create policy gym_members_del on public.members for delete to authenticated using (public.my_role() = 'admin');
revoke update on public.members from authenticated;
grant update (id, trainer_id, invite_code, data, updated_at) on public.members to authenticated;

-- sessions: 트레이너·관리자만 작성, 회원은 보기만
create policy gym_sessions_sel on public.sessions for select to authenticated using (public.can_see_member(member_id));
create policy gym_sessions_ins on public.sessions for insert to authenticated with check (public.is_staff() and public.can_see_member(member_id));
create policy gym_sessions_upd on public.sessions for update to authenticated using (public.is_staff() and public.can_see_member(member_id)) with check (public.is_staff() and public.can_see_member(member_id));
create policy gym_sessions_del on public.sessions for delete to authenticated using (public.is_staff() and public.can_see_member(member_id));
revoke update on public.sessions from authenticated;
grant update (id, member_id, trainer_id, data, updated_at) on public.sessions to authenticated;

-- 식단·개인운동·인바디·사진: 회원 본인과 담당 트레이너가 작성
do $$
declare t text;
begin
  foreach t in array array['meals','personal','inbody','photos'] loop
    execute format('create policy gym_%1$s_sel on public.%1$I for select to authenticated using (public.can_see_member(member_id))', t);
    execute format('create policy gym_%1$s_ins on public.%1$I for insert to authenticated with check (public.can_see_member(member_id))', t);
    execute format('create policy gym_%1$s_upd on public.%1$I for update to authenticated using (public.can_see_member(member_id)) with check (public.can_see_member(member_id))', t);
    execute format('create policy gym_%1$s_del on public.%1$I for delete to authenticated using (public.can_see_member(member_id))', t);
  end loop;
end $$;

-- 결제: 관리자 전체, 트레이너는 본인이 판 것만. 확인된 결제는 트레이너가 고치거나 지울 수 없어요.
create policy gym_payments_sel on public.payments for select to authenticated
  using (public.my_role() = 'admin' or (public.my_role() = 'trainer' and trainer_id = public.my_trainer_id()));
create policy gym_payments_ins on public.payments for insert to authenticated
  with check (public.my_role() = 'admin' or (public.my_role() = 'trainer' and trainer_id = public.my_trainer_id() and public.can_see_member(member_id)));
create policy gym_payments_upd on public.payments for update to authenticated
  using (public.my_role() = 'admin' or (public.my_role() = 'trainer' and trainer_id = public.my_trainer_id() and status = 'pending'))
  with check (public.my_role() = 'admin' or (public.my_role() = 'trainer' and trainer_id = public.my_trainer_id()));
create policy gym_payments_del on public.payments for delete to authenticated
  using (public.my_role() = 'admin' or (public.my_role() = 'trainer' and trainer_id = public.my_trainer_id() and status = 'pending'));

-- 정산: 관리자만 작성, 트레이너는 본인 것만 보기
do $$
declare t text;
begin
  foreach t in array array['trainer_pay','settlements'] loop
    execute format('create policy gym_%1$s_sel on public.%1$I for select to authenticated using (public.my_role() = ''admin'' or (public.my_role() = ''trainer'' and trainer_id = public.my_trainer_id()))', t);
    execute format('create policy gym_%1$s_ins on public.%1$I for insert to authenticated with check (public.my_role() = ''admin'')', t);
    execute format('create policy gym_%1$s_upd on public.%1$I for update to authenticated using (public.my_role() = ''admin'') with check (public.my_role() = ''admin'')', t);
    execute format('create policy gym_%1$s_del on public.%1$I for delete to authenticated using (public.my_role() = ''admin'')', t);
  end loop;
end $$;

-- 추천 식단·숙제: 트레이너가 보내고, 회원은 체크(수정)만
create policy gym_plans_sel on public.plans for select to authenticated using (public.can_see_member(member_id));
create policy gym_plans_ins on public.plans for insert to authenticated with check (public.is_staff() and public.can_see_member(member_id));
create policy gym_plans_upd on public.plans for update to authenticated using (public.can_see_member(member_id)) with check (public.can_see_member(member_id));
create policy gym_plans_del on public.plans for delete to authenticated using (public.is_staff() and public.can_see_member(member_id));

-- 공지·운동 목록·센터 설정: 모두 보고, 관리자만 작성
do $$
declare t text;
begin
  foreach t in array array['notices','exercises','settings'] loop
    execute format('create policy gym_%1$s_sel on public.%1$I for select to authenticated using (true)', t);
    execute format('create policy gym_%1$s_ins on public.%1$I for insert to authenticated with check (public.my_role() = ''admin'')', t);
    execute format('create policy gym_%1$s_upd on public.%1$I for update to authenticated using (public.my_role() = ''admin'') with check (public.my_role() = ''admin'')', t);
    execute format('create policy gym_%1$s_del on public.%1$I for delete to authenticated using (public.my_role() = ''admin'')', t);
  end loop;
end $$;

-- 푸시 알림 구독: 본인 것만
create policy gym_push_all on public.push_subscriptions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- 사진 저장소 ----------
-- media: 해부학 이미지 등 공개 이미지 (관리자만 업로드)
-- photos: 비포·애프터 사진 (본인·담당 트레이너·관리자만 볼 수 있음)
insert into storage.buckets (id, name, public) values ('media','media', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('photos','photos', false) on conflict (id) do nothing;

do $$
declare r record;
begin
  for r in select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'gym_%' loop
    execute format('drop policy %I on storage.objects', r.policyname);
  end loop;
end $$;

create policy gym_media_read  on storage.objects for select using (bucket_id = 'media');
create policy gym_media_write on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.my_role() = 'admin');
create policy gym_media_upd   on storage.objects for update to authenticated using (bucket_id = 'media' and public.my_role() = 'admin');
create policy gym_media_del   on storage.objects for delete to authenticated using (bucket_id = 'media' and public.my_role() = 'admin');

create policy gym_photos_read  on storage.objects for select to authenticated using (bucket_id = 'photos' and public.can_see_member(split_part(name, '/', 1)));
create policy gym_photos_write on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.can_see_member(split_part(name, '/', 1)));
create policy gym_photos_upd   on storage.objects for update to authenticated using (bucket_id = 'photos' and public.can_see_member(split_part(name, '/', 1)));
create policy gym_photos_del   on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.can_see_member(split_part(name, '/', 1)));

-- ---------- 함수 실행 권한 ----------
grant execute on function public.my_role(), public.my_trainer_id(), public.my_member_id(), public.is_staff(), public.can_see_member(text) to anon, authenticated;

-- ===== 회원·트레이너가 직접 추가하는 음식 (user_foods) =====
create table if not exists public.user_foods (
  id text primary key,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_foods enable row level security;
drop policy if exists gym_uf_sel on public.user_foods;
drop policy if exists gym_uf_ins on public.user_foods;
drop policy if exists gym_uf_upd on public.user_foods;
drop policy if exists gym_uf_del on public.user_foods;
-- 로그인한 센터 사람(관리자·트레이너·회원) 모두 볼 수 있어요
create policy gym_uf_sel on public.user_foods for select to authenticated using (public.my_role() in ('admin','trainer','member'));
-- 추가는 본인 이름으로만
create policy gym_uf_ins on public.user_foods for insert to authenticated with check (created_by = auth.uid() and public.my_role() in ('admin','trainer','member'));
-- 고치기·지우기는 본인 것만, 관리자는 전부
create policy gym_uf_upd on public.user_foods for update to authenticated using (created_by = auth.uid() or public.my_role() = 'admin') with check (created_by = auth.uid() or public.my_role() = 'admin');
create policy gym_uf_del on public.user_foods for delete to authenticated using (created_by = auth.uid() or public.my_role() = 'admin');
grant select, insert, update, delete on public.user_foods to authenticated;
grant select, insert, update, delete on public.user_foods to service_role;
revoke update on public.user_foods from authenticated;
grant update (id, data, updated_at) on public.user_foods to authenticated;

-- ===== 로그인 전 화면에 쓰는 센터 이름·로고·색 + 알림 공개 키 (비밀 값은 주지 않아요) =====
create or replace function public.get_brand() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'brand', coalesce((select data from public.settings where key = 'brand'), '{}'::jsonb),
    'push', (select value from public.app_secrets where key = 'vapid_public'))
$$;
grant execute on function public.get_brand() to anon, authenticated;

-- ===== 비밀번호를 잊은 사람의 비밀번호 바꾸기 (SQL Editor에서만: select public.set_password('이메일', '새비밀번호');) =====
create extension if not exists pgcrypto with schema extensions;
create or replace function public.set_password(user_email text, new_password text) returns text
language plpgsql security definer set search_path = public, extensions as $$
begin
  if length(coalesce(new_password, '')) < 8 then return '비밀번호는 8자 이상으로 정해 주세요'; end if;
  update auth.users set encrypted_password = crypt(new_password, gen_salt('bf', 10)), updated_at = now() where lower(email) = lower(trim(user_email));
  if not found then return '그 이메일로 가입한 계정이 없어요'; end if;
  return '비밀번호를 바꿨어요';
end $$;
revoke all on function public.set_password(text, text) from public, anon, authenticated;

-- ===== 수업 알림 예약: 10분마다 알림 함수(send-reminders)를 불러요 =====
-- 주소와 비밀 값은 앱의 [센터 설정 → 휴대폰 알림 → 알림 연결하기]를 누를 때 자동으로 채워져요.
create or replace function public.run_reminders() returns void
language plpgsql security definer set search_path = public as $$
declare u text; s text; k text;
begin
  select value into u from public.app_secrets where key = 'function_url';
  select value into s from public.app_secrets where key = 'cron_secret';
  select value into k from public.app_secrets where key = 'anon_key';
  if u is null or s is null then return; end if; -- 아직 알림을 연결하지 않았어요
  perform net.http_post(url := u, body := '{}'::jsonb,
    headers := jsonb_strip_nulls(jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', s, 'apikey', k)));
end $$;
revoke all on function public.run_reminders() from public, anon, authenticated;

do $$
begin
  create extension if not exists pg_cron;
  create extension if not exists pg_net;
  perform cron.unschedule(jobid) from cron.job where jobname = 'gym-reminders';
  perform cron.schedule('gym-reminders', '*/10 * * * *', 'select public.run_reminders()');
  delete from public.app_secrets where key = 'cron_error';
exception when others then
  -- 예약에 실패해도 나머지 설치는 끝내요. 앱의 [센터 설정 → 휴대폰 알림]에 이유가 보여요.
  insert into public.app_secrets (key, value) values ('cron_error', sqlerrm)
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;

-- 관리자가 앱에서 알림 상태를 확인
create or replace function public.reminder_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare on_cron boolean := false;
begin
  if coalesce(public.my_role(), '') <> 'admin' then return '{}'::jsonb; end if;
  begin
    execute 'select exists (select 1 from cron.job where jobname = ''gym-reminders'' and active)' into on_cron;
  exception when others then on_cron := false;
  end;
  return jsonb_build_object('cron', on_cron,
    'linked', exists (select 1 from public.app_secrets where key = 'function_url'),
    'error', (select value from public.app_secrets where key = 'cron_error'),
    'last_run', (select value from public.app_secrets where key = 'last_run'));
end $$;
revoke all on function public.reminder_status() from public, anon;
grant execute on function public.reminder_status() to authenticated;

-- ===== 비밀 값 잠그기 + 처음 설치할 때 값 만들기 =====
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from public, anon, authenticated;
insert into public.app_secrets (key, value)
  values ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (key) do nothing;
insert into public.app_secrets (key, value)
  select 'admin_code', upper(substr(md5(gen_random_uuid()::text || gen_random_uuid()::text), 1, 10))
  where not exists (select 1 from public.profiles where role = 'admin') on conflict (key) do nothing;

-- ===== 설치 결과 =====
select case when exists (select 1 from public.profiles where role = 'admin')
    then '설치 완료 · 이미 관리자 계정이 있어요'
    else '설치 완료 · 오른쪽 코드로 앱에서 가입하면 관리자가 돼요' end as "결과",
  coalesce((select value from public.app_secrets where key = 'admin_code'), '-') as "관리자 가입 코드";
