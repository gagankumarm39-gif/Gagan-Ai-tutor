create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '', class_level int check (class_level in (11,12)), target_exam_year int,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.study_chapters (
  id uuid primary key default gen_random_uuid(), subject text not null check(subject in ('Physics','Chemistry','Biology')),
  class_level int not null check(class_level in (11,12)), title text not null, sort_order int not null default 0,
  created_at timestamptz not null default now(), unique(subject,class_level,title)
);
create table if not exists public.study_topics (
  id uuid primary key default gen_random_uuid(), chapter_id uuid not null references public.study_chapters(id) on delete cascade,
  title text not null, summary text not null default '', content text not null default '', source_label text not null default 'Gagan original study note', sort_order int not null default 0,
  created_at timestamptz not null default now(), unique(chapter_id,title)
);
create table if not exists public.tutor_sessions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New learning session', mode text not null default 'Explain' check(mode in ('Explain','Socratic','Exam','Revision','Beginner')),
  subject text, chapter_id uuid references public.study_chapters(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.tutor_messages (
  id uuid primary key default gen_random_uuid(), session_id uuid not null references public.tutor_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, role text not null check(role in ('user','assistant','system')),
  content text not null, provider text, created_at timestamptz not null default now()
);
create table if not exists public.topic_progress (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.study_topics(id) on delete cascade,
  confidence smallint not null default 0 check(confidence between 0 and 100), status text not null default 'new' check(status in ('new','learning','familiar','mastered')),
  last_studied_at timestamptz, updated_at timestamptz not null default now(), unique(user_id,topic_id)
);
create table if not exists public.practice_questions (
  id uuid primary key default gen_random_uuid(), topic_id uuid references public.study_topics(id) on delete set null,
  subject text not null, prompt text not null, options jsonb not null, answer_index smallint not null check(answer_index between 0 and 3),
  explanation text not null, difficulty text not null default 'NEET standard', source text not null default 'Gagan original', created_at timestamptz not null default now()
);
create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.practice_questions(id) on delete cascade, selected_index smallint check(selected_index between 0 and 3),
  is_correct boolean not null, time_spent_seconds int, attempted_at timestamptz not null default now()
);
create table if not exists public.learning_memory (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  memory_type text not null check(memory_type in ('preference','strength','misconception','goal','summary')),
  subject text, topic_id uuid references public.study_topics(id) on delete set null, note text not null,
  confidence numeric(4,3) not null default 0.5 check(confidence between 0 and 1), last_used_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'My study plan', start_date date not null, end_date date not null, weekly_target_minutes int not null default 600,
  active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check(end_date >= start_date)
);
create table if not exists public.revision_schedule (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.study_topics(id) on delete cascade, due_at timestamptz not null,
  completed_at timestamptz, interval_days int not null default 1, created_at timestamptz not null default now(), unique(user_id,topic_id,due_at)
);
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  teaching_mode text not null default 'Explain', voice_enabled boolean not null default true, theme text not null default 'dark',
  preferences jsonb not null default '{}', updated_at timestamptz not null default now()
);
create table if not exists public.uploaded_files (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null default 'question-images', storage_path text not null, mime_type text not null,
  size_bytes bigint not null check(size_bytes between 1 and 6291456), created_at timestamptz not null default now(), unique(bucket,storage_path)
);

create index if not exists tutor_sessions_user_updated_idx on public.tutor_sessions(user_id,updated_at desc);
create index if not exists tutor_messages_session_created_idx on public.tutor_messages(session_id,created_at);
create index if not exists topic_progress_user_status_idx on public.topic_progress(user_id,status);
create index if not exists practice_attempts_user_time_idx on public.practice_attempts(user_id,attempted_at desc);
create index if not exists learning_memory_user_type_idx on public.learning_memory(user_id,memory_type);
create index if not exists revision_schedule_user_due_idx on public.revision_schedule(user_id,due_at);
create index if not exists study_topics_chapter_order_idx on public.study_topics(chapter_id,sort_order);

create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger sessions_updated before update on public.tutor_sessions for each row execute function public.set_updated_at();
create trigger progress_updated before update on public.topic_progress for each row execute function public.set_updated_at();
create trigger memory_updated before update on public.learning_memory for each row execute function public.set_updated_at();
create trigger plans_updated before update on public.study_plans for each row execute function public.set_updated_at();
create trigger preferences_updated before update on public.user_preferences for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.study_chapters enable row level security;
alter table public.study_topics enable row level security;
alter table public.tutor_sessions enable row level security;
alter table public.tutor_messages enable row level security;
alter table public.topic_progress enable row level security;
alter table public.practice_questions enable row level security;
alter table public.practice_attempts enable row level security;
alter table public.learning_memory enable row level security;
alter table public.study_plans enable row level security;
alter table public.revision_schedule enable row level security;
alter table public.user_preferences enable row level security;
alter table public.uploaded_files enable row level security;

create policy "profiles select own" on public.profiles for select using (auth.uid()=id);
create policy "profiles insert own" on public.profiles for insert with check (auth.uid()=id);
create policy "profiles update own" on public.profiles for update using (auth.uid()=id) with check (auth.uid()=id);
create policy "curriculum readable by signed in" on public.study_chapters for select to authenticated using (true);
create policy "topics readable by signed in" on public.study_topics for select to authenticated using (true);
create policy "questions readable by signed in" on public.practice_questions for select to authenticated using (true);
create policy "sessions own" on public.tutor_sessions for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "messages own" on public.tutor_messages for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "progress own" on public.topic_progress for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "attempts own" on public.practice_attempts for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "memory own" on public.learning_memory for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "plans own" on public.study_plans for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "revision own" on public.revision_schedule for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "preferences own" on public.user_preferences for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "files own" on public.uploaded_files for all using (auth.uid()=user_id) with check (auth.uid()=user_id);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('question-images','question-images',false,6291456,array['image/png','image/jpeg','image/webp']) on conflict(id) do nothing;
create policy "question images read own" on storage.objects for select to authenticated using (bucket_id='question-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "question images insert own" on storage.objects for insert to authenticated with check (bucket_id='question-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "question images delete own" on storage.objects for delete to authenticated using (bucket_id='question-images' and (storage.foldername(name))[1]=auth.uid()::text);
