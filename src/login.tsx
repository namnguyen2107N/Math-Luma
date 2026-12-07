import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from './auth';
import { demoCredentials } from './auth-config';
import { BrandMark, FractionDiagram, Icon } from './illustrations';

export function LoginPage() {
  const auth = useAuth();
  const heading = useRef<HTMLHeadingElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [field, setField] = useState<'email' | 'password' | null>(null);
  const loginId = 'login-error';

  useEffect(() => {
    document.title = 'Đăng nhập · MathLuma';
    heading.current?.focus();
  }, []);

  function clearError() {
    setError('');
    setField(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || auth.status !== 'ready') return;
    const address = email.trim();
    if (!address || !emailInput.current?.validity.valid) {
      setField('email');
      setError('Em hãy nhập địa chỉ email hợp lệ.');
      emailInput.current?.focus();
      return;
    }
    if (!password) {
      setField('password');
      setError('Em hãy nhập mật khẩu.');
      passwordInput.current?.focus();
      return;
    }
    clearError();
    setPending(true);
    const message = await auth.signIn(address, password);
    if (message) {
      setError(message);
      setPending(false);
    }
  }

  function fillDemo() {
    setEmail(demoCredentials.email);
    setPassword(demoCredentials.password);
    setVisible(false);
    clearError();
    submitButton.current?.focus();
  }

  return <main className="login-page" lang="vi">
    <div className="login-frame">
      <div className="login-visual">
        <div className="brand login-brand" aria-label="MathLuma"><BrandMark/><span>Math<span>Luma</span></span></div>
        <div className="login-visual-copy">
          <p>Toán lớp 5 · Tiếng Anh</p>
          <h2>Học Toán bằng hình ảnh.</h2>
        </div>
        <div className="login-illustration" aria-hidden="true">
          <FractionDiagram parts={2} selected={1} hero/>
          <span className="login-math-chip">120 <small>km</small></span>
        </div>
      </div>
      <section className="login-content" aria-labelledby="login-title">
        <div className="login-form-heading">
          <div className="login-welcome-icon" aria-hidden="true"><Icon name="lock" size={24}/></div>
          <h1 ref={heading} id="login-title" tabIndex={-1}>Đăng nhập</h1>
          <p>Đăng nhập để vào lớp học MathLuma.</p>
        </div>
        {auth.status === 'unavailable' ? <div className="login-service-error" role="alert">
          <p>Dịch vụ đăng nhập hiện chưa sẵn sàng.</p>
          <button className="button secondary" type="button" onClick={auth.retry}>Thử lại</button>
        </div> : <form className="login-form" onSubmit={submit} noValidate aria-busy={pending || auth.status === 'checking'}>
          <div className="login-field">
            <label htmlFor="login-email">Email</label>
            <input id="login-email" ref={emailInput} type="email" autoComplete="username" autoCapitalize="none" spellCheck={false}
              enterKeyHint="next" required maxLength={254} placeholder="Email tài khoản của em" value={email}
              aria-invalid={field === 'email' || undefined} aria-describedby={field === 'email' ? loginId : undefined}
              onChange={event => { setEmail(event.target.value); clearError(); }}/>
          </div>
          <div className="login-field">
            <label htmlFor="login-password">Mật khẩu</label>
            <div className="login-password">
              <input id="login-password" ref={passwordInput} type={visible ? 'text' : 'password'} autoComplete="current-password"
                enterKeyHint="go" required placeholder="Nhập mật khẩu" value={password}
                aria-invalid={field === 'password' || undefined} aria-describedby={field === 'password' ? loginId : undefined}
                onChange={event => { setPassword(event.target.value); clearError(); }}/>
              <button type="button" className="login-reveal" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                onClick={() => setVisible(previous => !previous)}><Icon name={visible ? 'eye-off' : 'eye'} size={20}/></button>
            </div>
          </div>
          {error && <p className="login-error" id={loginId} role="alert">{error}</p>}
          <button ref={submitButton} className="button primary login-submit" type="submit" disabled={pending || auth.status === 'checking'}>
            {pending ? 'Đang đăng nhập…' : 'Đăng nhập'} <Icon name="arrow" size={20}/>
          </button>
          {auth.demo && <div className="login-demo">
            <span>Muốn học thử?</span>
            <button className="button text-button" type="button" onClick={fillDemo} disabled={pending}>Dùng tài khoản demo</button>
          </div>}
        </form>}
      </section>
    </div>
  </main>;
}

