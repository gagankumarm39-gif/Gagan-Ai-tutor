-- Add classroom, lesson and collaborative learning structures without replacing the base schema.
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(), class_level int not null check(class_level in (11,12)),
  name text not null check(name in ('Physics','Chemistry','Botany','Zoology')), slug text not null,
  created_at timestamptz not null default now(), unique(class_level,slug)
);
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(), subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null, sort_order int not null default 0, created_at timestamptz not null default now(), unique(subject_id,title)
);
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(), chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null, objectives jsonb not null default '[]', source_label text not null default 'Gagan original lesson notes',
  content jsonb not null default '{}', sort_order int not null default 0, created_at timestamptz not null default now(), unique(chapter_id,title)
);
create table if not exists public.teaching_events (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.tutor_sessions(id) on delete cascade, event_type text not null check(event_type in ('speech','write','highlight','diagram','checkpoint','pause','resume','stop')),
  sequence_no int not null, payload jsonb not null default '{}', created_at timestamptz not null default now(), unique(session_id,sequence_no)
);
create table if not exists public.teaching_sections (
  id uuid primary key default gen_random_uuid(), session_id uuid not null references public.tutor_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, heading text not null, body text not null,
  section_type text not null default 'explanation' check(section_type in ('intro','definition','explanation','example','equation','checkpoint','revision')),
  sort_order int not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.teaching_diagrams (
  id uuid primary key default gen_random_uuid(), session_id uuid not null references public.tutor_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, title text not null,
  diagram_type text not null, drawing_spec jsonb not null, created_at timestamptz not null default now()
);
create table if not exists public.study_rooms (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Study room', invite_code text not null unique default upper(substr(encode(gen_random_bytes(6),'hex'),1,8)),
  created_at timestamptz not null default now(), expires_at timestamptz, is_active boolean not null default true
);
create table if not exists public.room_members (
  room_id uuid not null references public.study_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'student' check(role in ('owner','student')), joined_at timestamptz not null default now(),
  primary key(room_id,user_id)
);
create index if not exists chapters_subject_order_idx on public.chapters(subject_id,sort_order);
create index if not exists lessons_chapter_order_idx on public.lessons(chapter_id,sort_order);
create index if not exists teaching_events_session_sequence_idx on public.teaching_events(session_id,sequence_no);
create index if not exists teaching_sections_user_session_idx on public.teaching_sections(user_id,session_id,sort_order);
create index if not exists teaching_diagrams_user_session_idx on public.teaching_diagrams(user_id,session_id);
create index if not exists room_members_user_joined_idx on public.room_members(user_id,joined_at desc);

alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.lessons enable row level security;
alter table public.teaching_events enable row level security;
alter table public.teaching_sections enable row level security;
alter table public.teaching_diagrams enable row level security;
alter table public.study_rooms enable row level security;
alter table public.room_members enable row level security;
create policy "subjects readable by signed in" on public.subjects for select to authenticated using (true);
create policy "chapters readable by signed in" on public.chapters for select to authenticated using (true);
create policy "lessons readable by signed in" on public.lessons for select to authenticated using (true);
create policy "teaching events own" on public.teaching_events for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id and exists(select 1 from public.tutor_sessions s where s.id=session_id and s.user_id=auth.uid()));
create policy "teaching sections own" on public.teaching_sections for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id and exists(select 1 from public.tutor_sessions s where s.id=session_id and s.user_id=auth.uid()));
create policy "teaching diagrams own" on public.teaching_diagrams for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id and exists(select 1 from public.tutor_sessions s where s.id=session_id and s.user_id=auth.uid()));
-- Security-definer predicates avoid recursive room/roster RLS policies.
create or replace function public.is_room_member(room_uuid uuid) returns boolean
language sql stable security definer set search_path=public set row_security=off as $$
  select exists(select 1 from public.room_members m where m.room_id=room_uuid and m.user_id=auth.uid());
$$;
create or replace function public.is_room_owner(room_uuid uuid) returns boolean
language sql stable security definer set search_path=public set row_security=off as $$
  select exists(select 1 from public.study_rooms r where r.id=room_uuid and r.owner_id=auth.uid());
$$;
revoke all on function public.is_room_member(uuid) from public;
revoke all on function public.is_room_owner(uuid) from public;
grant execute on function public.is_room_member(uuid) to authenticated;
grant execute on function public.is_room_owner(uuid) to authenticated;
create policy "rooms read by members" on public.study_rooms for select to authenticated using (public.is_room_member(id));
create policy "room owners create" on public.study_rooms for insert to authenticated with check (auth.uid()=owner_id);
create policy "room owners update" on public.study_rooms for update to authenticated using (auth.uid()=owner_id) with check (auth.uid()=owner_id);
create policy "room owners delete" on public.study_rooms for delete to authenticated using (auth.uid()=owner_id);
create policy "members read own room roster" on public.room_members for select to authenticated using (user_id=auth.uid() or public.is_room_owner(room_id));
create policy "room owner manages membership" on public.room_members for all to authenticated using (public.is_room_owner(room_id)) with check (public.is_room_owner(room_id));

-- Keep the room roster and parent room owner consistent for newly created rooms.
create or replace function public.add_room_owner() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.room_members(room_id,user_id,role) values(new.id,new.owner_id,'owner') on conflict do nothing; return new; end; $$;
create trigger study_room_add_owner after insert on public.study_rooms for each row execute function public.add_room_owner();

-- Joining by invite code never grants access to rooms outside the authenticated user's membership.
create or replace function public.join_study_room(code text) returns uuid
language plpgsql security definer set search_path=public as $$
declare target uuid; viewer uuid := auth.uid();
begin
  if viewer is null then raise exception 'Authentication required'; end if;
  select id into target from public.study_rooms where invite_code=upper(trim(code)) and is_active and (expires_at is null or expires_at>now());
  if target is null then raise exception 'Invite code is invalid or expired'; end if;
  insert into public.room_members(room_id,user_id,role) values(target,viewer,'student') on conflict(room_id,user_id) do nothing;
  return target;
end; $$;
revoke all on function public.join_study_room(text) from public;
grant execute on function public.join_study_room(text) to authenticated;
