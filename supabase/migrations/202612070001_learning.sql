begin;

create table public.learning_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  status text not null default 'active' check (status in ('active', 'completed', 'abandoned', 'interrupted')),
  app_version text not null check (app_version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  content_version text not null check (content_version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  storage_mode text not null check (storage_mode = 'remote'),
  check (ended_at is null or ended_at >= started_at)
);

create function public.mathluma_event_fields(event_type text, payload jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(payload) = 'object'
    and octet_length(payload::text) <= 1200
    and case event_type
      when 'SESSION_STARTED' then payload - array['app_version','content_version','storage_mode'] = '{}'::jsonb
      when 'MODULE_OPENED' then payload - 'module_code' = '{}'::jsonb
      when 'LESSON_STARTED' then payload - array['lesson_code','module_code'] = '{}'::jsonb
      when 'VOCABULARY_OPENED' then payload - 'vocabulary_id' = '{}'::jsonb
      when 'AUDIO_PLAYED' then payload - 'vocabulary_id' = '{}'::jsonb
      when 'MODEL_INTERACTION' then payload - array['model_code','action_code','state_summary'] = '{}'::jsonb
        and jsonb_typeof(payload->'state_summary') = 'object'
        and (payload->'state_summary') - array['parts_total','selected_parts','distance_km','time_hours'] = '{}'::jsonb
        and not exists (select 1 from jsonb_each(payload->'state_summary') as item where jsonb_typeof(item.value) <> 'number')
      when 'HINT_REQUESTED' then payload - array['hint_id','hint_level','support_type'] = '{}'::jsonb
      when 'ANSWER_SUBMITTED' then payload - array['question_id','attempt_number','answer_type','is_correct','feedback_code'] = '{}'::jsonb
      when 'FEEDBACK_VIEWED' then payload - array['question_id','feedback_code','state'] = '{}'::jsonb
      when 'EXPLANATION_SUBMITTED' then payload - array['text_length','language_mode','response_reference'] = '{}'::jsonb
        and jsonb_typeof(payload->'text_length') = 'number'
        and payload->>'language_mode' in ('en','vi','mixed','unspecified')
        and payload->>'response_reference' ~ '^[[:xdigit:]-]{36}$'
      when 'SUPPORT_OPENED' then payload - array['support_type','index'] = '{}'::jsonb
      when 'ACTIVITY_COMPLETED' then payload - 'lesson_code' = '{}'::jsonb
      when 'LESSON_COMPLETED' then payload - array['lesson_code','completion_status'] = '{}'::jsonb
      else false
    end
    and not exists (select 1 from jsonb_each(payload) as item
      where item.key <> 'state_summary' and
        (jsonb_typeof(item.value) not in ('string', 'number', 'boolean', 'null')
          or (jsonb_typeof(item.value) = 'string' and (item.value #>> '{}') !~ '^[A-Za-z0-9_.-]{1,60}$')));
$$;

create table public.learning_events (
  event_id uuid primary key,
  session_id uuid not null references public.learning_sessions(session_id) on delete cascade,
  event_type text not null,
  activity_code text check (activity_code ~ '^[A-Z0-9_]{1,50}$'),
  occurred_at timestamptz not null,
  created_at timestamptz not null default now(),
  schema_version integer not null check (schema_version = 1),
  payload jsonb not null check (public.mathluma_event_fields(event_type, payload) is true)
);

create table public.activity_attempts (
  attempt_id uuid primary key,
  session_id uuid not null references public.learning_sessions(session_id) on delete cascade,
  activity_code text not null check (activity_code ~ '^[A-Z0-9_]{1,50}$'),
  attempt_number integer not null check (attempt_number > 0),
  submitted_at timestamptz not null,
  answer_type text not null check (answer_type in ('fraction_input','short_numeric','numeric_with_unit','single_choice','open_explanation')),
  answer_value jsonb not null,
  is_correct boolean,
  feedback_code text check (feedback_code ~ '^[A-Z0-9_]{1,60}$'),
  unique (session_id, activity_code, attempt_number),
  check (jsonb_typeof(answer_value) = 'object' and octet_length(answer_value::text) <= 600),
  check ((
    case when answer_type = 'open_explanation' then is_correct is null and feedback_code is null
      and answer_value - array['text_length','language_mode','response_reference'] = '{}'::jsonb
      and jsonb_typeof(answer_value->'text_length') = 'number'
      and (answer_value->>'text_length')::numeric between 1 and 800
      and answer_value->>'language_mode' in ('en','vi','mixed','unspecified')
      and answer_value->>'response_reference' = attempt_id::text
    else is_correct is not null
      and answer_value - array['value','numerator','denominator','decimal','option','unit','unit_status','question_id','state'] = '{}'::jsonb
      and answer_value->>'question_id' ~ '^[A-Z0-9_]{1,50}$'
      and answer_value->>'state' in ('correct','incorrect','partial')
      and (not answer_value ? 'option' or answer_value->>'option' ~ '^[a-z0-9_/]{1,40}$')
      and (not answer_value ? 'unit' or answer_value->>'unit' = 'km/h')
      and (not answer_value ? 'unit_status' or answer_value->>'unit_status' in ('accepted','missing','incorrect'))
      and (not answer_value ? 'value' or jsonb_typeof(answer_value->'value') = 'number')
      and (not answer_value ? 'numerator' or jsonb_typeof(answer_value->'numerator') = 'number')
      and (not answer_value ? 'denominator' or jsonb_typeof(answer_value->'denominator') = 'number')
      and (not answer_value ? 'decimal' or jsonb_typeof(answer_value->'decimal') = 'number')
    end
  ) is true)
);

create index learning_sessions_user_started_idx on public.learning_sessions (user_id, started_at);
create index learning_events_session_time_idx on public.learning_events (session_id, occurred_at);
create index learning_events_type_time_idx on public.learning_events (event_type, occurred_at);
create index activity_attempts_activity_time_idx on public.activity_attempts (activity_code, submitted_at);

alter table public.learning_sessions enable row level security;
alter table public.learning_events enable row level security;
alter table public.activity_attempts enable row level security;

revoke all on public.learning_sessions, public.learning_events, public.activity_attempts from public, anon, authenticated;
grant select, insert on public.learning_sessions, public.learning_events, public.activity_attempts to authenticated;
grant select, insert, update, delete on public.learning_sessions, public.learning_events, public.activity_attempts to service_role;

create policy learner_selects_session on public.learning_sessions for select to authenticated
  using ((select auth.uid()) = user_id);
create policy learner_inserts_session on public.learning_sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy learner_selects_events on public.learning_events for select to authenticated
  using (exists (select 1 from public.learning_sessions s where s.session_id = learning_events.session_id and s.user_id = (select auth.uid())));
create policy learner_inserts_events on public.learning_events for insert to authenticated
  with check (exists (select 1 from public.learning_sessions s where s.session_id = learning_events.session_id and s.user_id = (select auth.uid())));
create policy learner_selects_attempts on public.activity_attempts for select to authenticated
  using (exists (select 1 from public.learning_sessions s where s.session_id = activity_attempts.session_id and s.user_id = (select auth.uid())));
create policy learner_inserts_attempts on public.activity_attempts for insert to authenticated
  with check (exists (select 1 from public.learning_sessions s where s.session_id = activity_attempts.session_id and s.user_id = (select auth.uid())));

commit;

