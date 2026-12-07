import { Component, lazy, Suspense, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { loginDestination } from './auth-config';
import { LoginPage } from './login';

const LearningApp = lazy(() => import('./app').then(module => ({ default: module.AuthenticatedApp })));

function LoadStatus() {
  return <main className="shell interior" lang="vi"><p role="status">Đang mở MathLuma…</p></main>;
}

class LearningErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="shell interior" lang="vi"><div className="card empty-state">
      <h1>Chưa mở được bài học</h1>
      <p>Em hãy tải lại trang để thử lại.</p>
      <button className="button primary" onClick={() => location.reload()}>Tải lại</button>
    </div></main>;
  }
}

function Gate() {
  const auth = useAuth();
  const location = useLocation();
  const login = location.pathname === '/login' || location.pathname === '/login/';
  if (auth.status === 'checking' && !login) return <LoadStatus/>;
  if (!auth.account) {
    if (login) return <LoginPage/>;
    const returnTo = location.pathname + location.search + location.hash;
    return <Navigate to="/login" replace state={{ returnTo }}/>;
  }

  if (login) return <Navigate to={loginDestination(location.state)} replace/>;
  return <LearningErrorBoundary key={auth.account.id}><Suspense fallback={<LoadStatus/>}>
    <LearningApp account={auth.account}/>
  </Suspense></LearningErrorBoundary>;
}

export function Entry() {
  return <AuthProvider><Gate/></AuthProvider>;
}

