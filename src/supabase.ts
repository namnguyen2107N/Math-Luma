import { createClient } from '@supabase/supabase-js';
import { supabasePublicKey, supabaseUrl } from './auth-config';

if (!supabaseUrl || !supabasePublicKey) {
  throw new Error('Missing MathLuma Supabase configuration.');
}

export const supabase = createClient(supabaseUrl, supabasePublicKey, {
  auth: { storageKey: 'mathluma-supabase-auth', detectSessionInUrl: false },
  global: { fetch: (input, init) => fetch(input, {
    ...init, signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(10_000)]) : AbortSignal.timeout(10_000),
  }) },
});

