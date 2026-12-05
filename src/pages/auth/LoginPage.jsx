import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  authRoleSlug,
  homePathForRole,
  isRoleAllowedForPath,
  roleAccessHint,
} from '../../utils/homePathForRole';
import { getApiBase } from '../../api/apiBase';
import { clearSession } from '../../api/authSession';
import { loginWithFingerprint } from '../../api/fingerprint';
import AppBrand from '../../components/brand/AppBrand';
import FingerprintCapture from '../../components/fingerprint/FingerprintCapture';
import AuthPageShell from './components/AuthPageShell';
import { auth } from './styles/authClasses';

const COAT_OF_ARMS_SRC =
  '/coat-of-arms-of-namibia-fde79406-29d7-4998-b650-8a01436de59-resize-750-removebg-preview.png';
const LOGIN_HERO_IMAGE_SRC = '/IMG-20241213-WA0031.jpg';

const KOPANO_VERTEX_URL = 'https://kopanovertex.com/';

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState('password');

  const returnTo = (() => {
    const params = new URLSearchParams(location.search);
    const fromQuery = params.get('from');
    if (fromQuery) {
      try {
        return decodeURIComponent(fromQuery);
      } catch {
        return fromQuery;
      }
    }
    return location.state?.from;
  })();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('expired') === '1') {
      setLoginError('Your session has expired. Please sign in again.');
      return;
    }
    if (params.get('forbidden') === '1') {
      const role = location.state?.attemptedRole;
      const path = location.state?.attemptedPath;
      if (role) {
        setLoginError(
          `You do not have access to ${path || 'that page'}. ${roleAccessHint(role)}`
        );
      } else {
        setLoginError('You do not have access to that page. Sign in with the correct role.');
      }
    }
  }, [location.search, location.state]);

  const now = new Date();

  function completeLogin(json) {
    if (!(json.success && json.data?.user && json.data?.accessToken)) {
      return false;
    }
    const { user, accessToken, refreshToken } = json.data;
    localStorage.setItem('accessToken', accessToken);
    if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(user));
    const roleSlug = authRoleSlug(user);
    const defaultHome = homePathForRole(roleSlug);
    if (!defaultHome || !isRoleAllowedForPath(defaultHome, user)) {
      clearSession();
      setLoginError(roleSlug ? roleAccessHint(roleSlug) : roleAccessHint(''));
      return true;
    }
    const forbidden = new URLSearchParams(location.search).get('forbidden') === '1';
    const useReturnTo =
      !forbidden &&
      returnTo &&
      returnTo.startsWith('/') &&
      isRoleAllowedForPath(returnTo, user);
    navigate(useReturnTo ? returnTo : defaultHome, { replace: true });
    return true;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    try {
      const res = await fetch(`${getApiBase()}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json().catch(() => ({}));

      if (completeLogin(json)) return;

      setLoginError(json.message || 'Invalid credentials');
    } catch {
      setLoginError(
        'Cannot reach the server. Start the backend (port 5000), then sign in with your hospital account.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFingerprintCaptured(result) {
    setLoginError('');
    setSubmitting(true);
    try {
      const json = await loginWithFingerprint(result.template);
      if (completeLogin(json)) return;
      setLoginError(json.message || 'Fingerprint was not recognised');
    } catch (err) {
      setLoginError(err.message || 'Fingerprint was not recognised');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthPageShell>
      <div className={auth.split}>
        <aside
          className={`${auth.heroPanel} relative isolate overflow-hidden bg-cover bg-center`}
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(15, 23, 42, 0.9) 0%, rgba(15, 118, 110, 0.72) 52%, rgba(15, 118, 110, 0.42) 100%), url(${LOGIN_HERO_IMAGE_SRC})`,
          }}
          aria-label="E-Health Management System"
        >
          <div className={`${auth.heroInner} relative z-10`}>
            <AppBrand variant="light" className="mb-6" />
            <h1 className={auth.heroTitle}>Login</h1>
            <p className={auth.heroMeta}>
              {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
              {' · '}
              {now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
            </p>
            <p className={auth.heroLead}>
              Sign in with your hospital account to access front office, clinical modules, and
              administration tools across the national health network.
            </p>
          </div>
          <p className={`${auth.heroFooter} relative z-10`}>
            A digital national solution by{' '}
            <a
              href={KOPANO_VERTEX_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-teal-100 underline-offset-2 hover:underline"
            >
              Kopano-Vertex
            </a>
          </p>
        </aside>

        <section className={auth.formPanel} aria-labelledby="login-form-title">
          <div className={auth.formInner}>
            <div className={auth.card}>
              <img
                className={auth.coat}
                src={COAT_OF_ARMS_SRC}
                alt="Coat of arms of Namibia"
                width={80}
                height={80}
                decoding="async"
              />
              <h2 id="login-form-title" className={auth.cardTitle}>
                Sign in
              </h2>
              <p className={auth.cardSubtitle}>
                {mode === 'fingerprint'
                  ? 'Scan your enrolled fingerprint on the DS-K1F820-F reader.'
                  : 'Enter your credentials to access your account.'}
              </p>

              <div className={auth.modeToggle} role="tablist" aria-label="Sign-in method">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'password'}
                  className={`${auth.modeBtn} ${mode === 'password' ? auth.modeBtnActive : ''}`}
                  onClick={() => { setMode('password'); setLoginError(''); }}
                >
                  Password
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'fingerprint'}
                  className={`${auth.modeBtn} ${mode === 'fingerprint' ? auth.modeBtnActive : ''}`}
                  onClick={() => { setMode('fingerprint'); setLoginError(''); }}
                >
                  Fingerprint
                </button>
              </div>

              {mode === 'fingerprint' ? (
                <div className="space-y-4">
                  <FingerprintCapture
                    mode="capture"
                    autoStart
                    onCaptured={handleFingerprintCaptured}
                    disabled={submitting}
                  />
                  {loginError ? (
                    <p role="alert" className={auth.error}>
                      {loginError}
                    </p>
                  ) : null}
                </div>
              ) : (
              <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                <div className={auth.field}>
                  <label htmlFor="login-email" className={auth.label}>
                    Email
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    className={auth.input}
                    autoComplete="email"
                    placeholder="you@hospital.gov"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className={auth.field}>
                  <label htmlFor="login-password" className={auth.label}>
                    Password
                  </label>
                  <div className={auth.passwordWrap}>
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      className={`${auth.input} pr-11`}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className={auth.passwordToggle}
                      onClick={() => setShowPassword((v) => !v)}
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <EyeIcon open={showPassword} />
                    </button>
                  </div>
                </div>

                {loginError ? (
                  <p role="alert" className={auth.error}>
                    {loginError}
                  </p>
                ) : null}

                <button type="submit" className={auth.submit} disabled={submitting}>
                  {submitting ? 'Signing in…' : 'Sign in'}
                </button>
              </form>
              )}
            </div>
          </div>
        </section>
      </div>
    </AuthPageShell>
  );
}
