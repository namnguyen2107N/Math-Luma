begin;

create policy learning_requires_registered_account on public.learning_sessions
  as restrictive for all to authenticated
  using (not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false))
  with check (not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false));

create policy learning_requires_registered_account on public.learning_events
  as restrictive for all to authenticated
  using (not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false))
  with check (not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false));

create policy learning_requires_registered_account on public.activity_attempts
  as restrictive for all to authenticated
  using (not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false))
  with check (not coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false));

commit;

