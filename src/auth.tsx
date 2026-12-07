import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { authMode, demoCredentials, type Account } from './auth-config';

const demoKey = 'mathluma.demo-login.v1';
const demoAccount = { id: 'mathluma-demo', demo: true } as const;
const networkMessage = 'Không thể kết nối để đăng nhập. Em thử lại nhé.';
type AuthState =
  | { status: 'checking' | 'unavailable'; account: null }
  | { status: 'ready'; account: Account | null };
type AuthContextValue = AuthState & {
  demo: boolean;
  retry: () => void;
  signIn: (email: string, password: string) => Promise<string | undefined>;
  signOut: () => Promise<string | undefined>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function demoSession() {
  try { return sessionStorage.getItem(demoKey) === 'signed-in' ? demoAccount : null; }
  catch { return null; }
}

function rememberDemo(active: boolean) {
  try {
    if (active) sessionStorage.setItem(demoKey, 'signed-in');
    else sessionStorage.removeItem(demoKey);
  } catch { /* The active demo session can still run in memory. */ }
}

function registeredAccount(user?: User | null): Account | null {
  return user && !user.is_anonymous ? { id: user.id, demo: false } : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const demo = authMode === 'demo';
  const [state, setState] = useState<AuthState>(() => demo
    ? { status: 'ready', account: demoSession() }
    : { status: 'checking', account: null });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (demo) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    void import('./supabase').then(async ({ supabase }) => {
      if (cancelled) return;
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (!cancelled && event !== 'INITIAL_SESSION') {
          setState({ status: 'ready', account: registeredAccount(session?.user) });
        }
      });
      stop = () => data.subscription.unsubscribe();
      const result = await supabase.auth.getSession();
      if (cancelled) return;
      const expired = result.error && ['refresh_token_not_found', 'refresh_token_already_used', 'session_not_found', 'bad_jwt'].includes(result.error.code ?? '');
      setState(result.error && !expired
        ? { status: 'unavailable', account: null }
        : { status: 'ready', account: registeredAccount(result.data.session?.user) });
    }).catch(() => {
      if (!cancelled) setState({ status: 'unavailable', account: null });
    });
    return () => { cancelled = true; stop?.(); };
  }, [demo, revision]);

  function retry() {
    setState({ status: 'checking', account: null });
    setRevision(value => value + 1);
  }

  async function signIn(email: string, password: string) {
    if (demo) {
      if (email.toLowerCase() !== demoCredentials.email || password !== demoCredentials.password) {
        return 'Email hoặc mật khẩu chưa đúng.';
      }
      rememberDemo(true);
      setState({ status: 'ready', account: demoAccount });
      return;
    }
    try {
      const { supabase } = await import('./supabase');
      const result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error) {
        if (result.error.code === 'email_not_confirmed') return 'Em cần xác nhận email trước khi đăng nhập.';
        if (result.error.code === 'invalid_credentials' || result.error.status === 400) return 'Email hoặc mật khẩu chưa đúng.';
        if (result.error.status === 429) return 'Em đã thử nhiều lần. Vui lòng đợi một lát rồi thử lại.';
        return networkMessage;
      }
      const account = registeredAccount(result.data.user);
      if (!result.data.session || !account) return networkMessage;
      setState({ status: 'ready', account });
    } catch { return networkMessage; }
  }

  async function signOut() {
    if (demo) rememberDemo(false);
    else {
      try {
        const { supabase } = await import('./supabase');
        const result = await supabase.auth.signOut({ scope: 'local' });
        if (result.error) return 'Đăng xuất chưa thành công. Em thử lại nhé.';
      } catch { return 'Đăng xuất chưa thành công. Em thử lại nhé.'; }
    }
    setState({ status: 'ready', account: null });
  }

  return <AuthContext.Provider value={{ ...state, demo, retry, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is missing.');
  return auth;
}

