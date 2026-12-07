import { supabase } from './supabase';

export async function remote(
  accountId: string,
  session: { session_id: string },
  attempts: Array<{ attempt_id: string }>,
  events: Array<{ event_id: string }>,
) {
  const current = await supabase.auth.getSession();
  if (current.error) throw current.error;
  const user = current.data.session?.user;
  if (!user || user.id !== accountId || user.is_anonymous) {
    throw new Error('The learning session does not match the signed-in account.');
  }
  const owner = await supabase.from('learning_sessions')
    .upsert({ ...session, user_id: accountId }, { onConflict: 'session_id', ignoreDuplicates: true });
  if (owner.error) throw owner.error;
  if (attempts.length) {
    const saved = await supabase.from('activity_attempts').upsert(attempts, { onConflict: 'attempt_id', ignoreDuplicates: true });
    if (saved.error) throw saved.error;
  }
  if (events.length) {
    const saved = await supabase.from('learning_events').upsert(events, { onConflict: 'event_id', ignoreDuplicates: true });
    if (saved.error) throw saved.error;
  }
}

