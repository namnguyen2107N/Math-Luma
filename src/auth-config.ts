export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
export const supabasePublicKey = import.meta.env.VITE_SUPABASE_PUBLIC_KEY?.trim() ?? '';
export const remoteEnabled = import.meta.env.VITE_REMOTE_PERSISTENCE === 'true';
export const authMode = supabaseUrl || supabasePublicKey || remoteEnabled ? 'supabase' : 'demo';

export interface Account {
  id: string;
  demo: boolean;
}

export const demoCredentials = { email: 'demo@mathluma.test', password: 'MathLuma2026' };

export function loginDestination(state: unknown) {
  if (!state || typeof state !== 'object' || !('returnTo' in state) || typeof state.returnTo !== 'string') return '/';
  const path = state.returnTo;
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\u0000-\u0020]/.test(path)) return '/';
  if (path.split(/[?#]/, 1)[0].replace(/\/+$/, '').toLowerCase() === '/login') return '/';
  return path;
}

