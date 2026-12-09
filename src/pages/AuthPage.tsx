import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ShieldCheck, Lock, Phone, Mail, User as UserIcon, KeyRound } from 'lucide-react';
import { AuthUser, useAuth } from '../context/AuthContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

function resolveRoleRedirect(role: AuthUser['role'], requestedRedirect: string | null): string {
  const safeRedirect =
    requestedRedirect && requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('/login')
      ? requestedRedirect
      : null;

  if (role === 'admin') {
    if (safeRedirect && safeRedirect.startsWith('/admin')) return safeRedirect;
    return '/admin';
  }
  if (role === 'hotel_owner') {
    if (safeRedirect && safeRedirect.startsWith('/partner')) return safeRedirect;
    return '/partner';
  }
  return safeRedirect || '/my-bookings';
}

export const AuthPage: React.FC = () => {
  const {
    user,
    isConfigured,
    login,
    register,
    sendPasswordReset,
    updatePassword,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const requestedRedirect = searchParams.get('redirect');
  const initialMode =
    searchParams.get('mode') === 'register'
      ? 'register'
      : searchParams.get('mode') === 'forgot'
      ? 'forgot'
      : searchParams.get('mode') === 'reset'
      ? 'reset'
      : 'login';

  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (mode === 'login') document.title = 'Sign In | AadiYatra';
    else if (mode === 'register') document.title = 'Create Account | AadiYatra';
    else if (mode === 'forgot') document.title = 'Reset Password | AadiYatra';
    else document.title = 'Set New Password | AadiYatra';
  }, [mode]);

  useEffect(() => {
    if (user && mode !== 'reset') {
      navigate(resolveRoleRedirect(user.role, requestedRedirect), { replace: true });
    }
  }, [user, mode, navigate, requestedRedirect]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await login(email, password);
        if (!res.ok || !res.user) {
          setError(res.error || 'Unable to sign in.');
          return;
        }
        navigate(resolveRoleRedirect(res.user.role, requestedRedirect), { replace: true });
        return;
      }

      if (mode === 'register') {
        const res = await register({ name, email, phone, password });
        if (!res.ok) {
          setError(res.error || 'Unable to create account.');
          return;
        }
        if (res.emailConfirmationRequired) {
          setNotice(
            'Account created. Please check your email inbox to confirm your address, then sign in.'
          );
          setMode('login');
          return;
        }
        if (res.user) {
          navigate(resolveRoleRedirect(res.user.role, requestedRedirect), { replace: true });
        }
        return;
      }

      if (mode === 'forgot') {
        const res = await sendPasswordReset(email);
        if (!res.ok) {
          setError(res.error || 'Could not send reset email.');
        } else {
          setNotice(
            res.message || 'If an account matches that email, a reset link has been sent.'
          );
        }
        return;
      }

      if (mode === 'reset') {
        if (password.length < 8) {
          setError('New password must be at least 8 characters.');
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          return;
        }
        const res = await updatePassword(password);
        if (!res.ok) {
          setError(res.error || 'Could not update password.');
          return;
        }
        setNotice('Password updated. Taking you to your dashboard...');
        if (user) {
          navigate(resolveRoleRedirect(user.role, requestedRedirect), { replace: true });
        } else {
          setMode('login');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <Header />

      <main className="flex-1 section">
        <div className="container-page max-w-md">
          {requestedRedirect?.includes('/cabs/review') && (
            <div className="mb-6 p-4 rounded-card bg-accent-soft border border-accent/20 text-sm text-text">
              <strong className="font-semibold text-accent block mb-1">
                Your cab journey details are saved
              </strong>
              Sign in or create an account below to review your route, fare breakdown, and submit your request.
            </div>
          )}

          {requestedRedirect?.startsWith('/partner') && (
            <div className="mb-6 p-4 rounded-card bg-accent-soft border border-accent/20 text-sm text-text">
              <strong className="font-semibold text-accent block mb-1">
                Hotel Partner Portal Sign In
              </strong>
              Sign in with your invited partner email to open your 5-step hotel dashboard. New hotels can{' '}
              <Link to="/partners" className="underline font-semibold text-accent">
                apply here without an account
              </Link>.
            </div>
          )}

          <div className="rounded-card border border-line bg-white p-6 sm:p-8 shadow-sh-1">
            {/* Mode Switch */}
            {(mode === 'login' || mode === 'register') && (
              <div className="grid grid-cols-2 p-1 rounded-btn bg-surface border border-line-soft mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setNotice(null);
                  }}
                  className={`min-h-[44px] rounded-input text-sm font-semibold transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-text shadow-sh-1'
                      : 'text-text-2 hover:text-text'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                    setNotice(null);
                  }}
                  className={`min-h-[44px] rounded-input text-sm font-semibold transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-text shadow-sh-1'
                      : 'text-text-2 hover:text-text'
                  }`}
                >
                  Create account
                </button>
              </div>
            )}

            <h1 className="text-2xl font-bold text-text mb-1">
              {mode === 'login'
                ? 'Sign in to AadiYatra'
                : mode === 'register'
                ? 'Create your AadiYatra account'
                : mode === 'forgot'
                ? 'Reset your password'
                : 'Choose a new password'}
            </h1>
            <p className="text-sm text-text-2 mb-6">
              {mode === 'login'
                ? 'One sign-in for travellers, hotel partners, and AadiYatra team members.'
                : mode === 'register'
                ? 'Track cab bookings, fare confirmations, and driver details in one place.'
                : mode === 'forgot'
                ? 'Enter your email address and we will send a password reset link.'
                : 'Enter a new password (at least 8 characters) to finish signing in.'}
            </p>

            {!isConfigured && (
              <div className="mb-5 p-3.5 rounded-input bg-notice-bg border border-notice-line text-sm text-[#5B4710]">
                Account authentication is not configured in this deployment yet.
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-input bg-notice-bg border border-notice-line text-sm font-medium text-danger"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="mb-5 p-3.5 rounded-input bg-accent-soft border border-accent/25 text-sm font-medium text-accent">
                {notice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block text-sm font-semibold text-text mb-1.5">
                      Full name *
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-text-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="e.g. Rohan Verma"
                        className="w-full min-h-[48px] pl-10 pr-4 rounded-input border border-line bg-white text-base text-text"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="auth-phone" className="block text-sm font-semibold text-text mb-1.5">
                      Mobile number (WhatsApp / Call updates) *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-text-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full min-h-[48px] pl-10 pr-4 rounded-input border border-line bg-white text-base text-text"
                      />
                    </div>
                  </div>
                </>
              )}

              {mode !== 'reset' && (
                <div>
                  <label htmlFor="auth-email" className="block text-sm font-semibold text-text mb-1.5">
                    Email address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-text-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-input border border-line bg-white text-base text-text"
                    />
                  </div>
                </div>
              )}

              {(mode === 'login' || mode === 'register' || mode === 'reset') && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="auth-password" className="block text-sm font-semibold text-text">
                      {mode === 'reset' ? 'New password *' : 'Password *'}
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError(null);
                          setNotice(null);
                        }}
                        className="text-xs font-semibold text-accent underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-text-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={mode === 'login' ? 6 : 8}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder={mode === 'login' ? 'Enter password' : 'Minimum 8 characters'}
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-input border border-line bg-white text-base text-text"
                    />
                  </div>
                </div>
              )}

              {mode === 'reset' && (
                <div>
                  <label htmlFor="auth-confirm-pass" className="block text-sm font-semibold text-text mb-1.5">
                    Confirm new password *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-text-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-confirm-pass"
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-input border border-line bg-white text-base text-text"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !isConfigured}
                className="btn btn-primary w-full mt-2 disabled:opacity-60"
              >
                {isSubmitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign in'
                  : mode === 'register'
                  ? 'Create account'
                  : mode === 'forgot'
                  ? 'Send reset link'
                  : 'Save new password'}
              </button>

              {(mode === 'forgot' || mode === 'reset') && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="w-full min-h-[40px] text-xs font-semibold text-text-2 underline cursor-pointer"
                >
                  ← Back to Sign in
                </button>
              )}
            </form>

            <div className="mt-6 pt-5 border-t border-line-soft space-y-2">
              <div className="flex items-start gap-2.5 text-xs text-text-2">
                <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>
                  Your account keeps your cab bookings, partner hotel setup, and live updates in one place. Previously registered test accounts can use Forgot password to set a new password.
                </span>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-text-2">
            Looking to plan a trip first?{' '}
            <Link to="/cabs" className="text-accent font-semibold underline">
              Explore Private Cab Booking
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AuthPage;
