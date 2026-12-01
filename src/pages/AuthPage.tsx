import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ShieldCheck, Lock, Phone, Mail, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

export const AuthPage: React.FC = () => {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const redirectTo = searchParams.get('redirect') || '/my-bookings';

  const [mode, setMode] = useState<'login' | 'register'>(
    searchParams.get('mode') === 'register' ? 'register' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = mode === 'login' ? 'Sign In | AadiYatra' : 'Create Account | AadiYatra';
  }, [mode]);

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    if (mode === 'login') {
      const res = await login(email, password);
      setIsSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Unable to sign in.');
        return;
      }
      navigate(redirectTo, { replace: true });
    } else {
      const res = await register({ name, email, phone, password });
      setIsSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Unable to create account.');
        return;
      }
      navigate(redirectTo, { replace: true });
    }
  };

  const handleFillOpsDemo = () => {
    setMode('login');
    setEmail('ops@aadiyatra.in');
    setPassword('AadiOps@2026');
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <Header />

      <main className="flex-1 section">
        <div className="container-page max-w-md">
          {redirectTo.includes('/cabs/review') && (
            <div className="mb-6 p-4 rounded-card bg-accent-soft border border-accent/20 text-sm text-text">
              <strong className="font-semibold text-accent block mb-1">
                Your cab journey details are saved
              </strong>
              Sign in or create an account below to review your route, fare breakdown, and submit your request.
            </div>
          )}

          <div className="rounded-card border border-line bg-white p-6 sm:p-8 shadow-sh-1">
            {/* Mode Switch */}
            <div className="grid grid-cols-2 p-1 rounded-btn bg-surface border border-line-soft mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[44px] rounded-input text-sm font-semibold transition-all cursor-pointer ${
                  mode === 'login' ? 'bg-white text-text shadow-sh-1' : 'text-text-2 hover:text-text'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`min-h-[44px] rounded-input text-sm font-semibold transition-all cursor-pointer ${
                  mode === 'register' ? 'bg-white text-text shadow-sh-1' : 'text-text-2 hover:text-text'
                }`}
              >
                Create account
              </button>
            </div>

            <h1 className="text-2xl font-bold text-text mb-1">
              {mode === 'login' ? 'Welcome back' : 'Create your AadiYatra account'}
            </h1>
            <p className="text-sm text-text-2 mb-6">
              {mode === 'login'
                ? 'Track booking verifications, driver assignments, and approved quotations.'
                : 'Required so our team can assign your private cab and share live status updates.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-input bg-notice-bg border border-notice-line text-sm font-medium text-danger"
              >
                {error}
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
                    placeholder="you@example.com"
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-input border border-line bg-white text-base text-text"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-sm font-semibold text-text mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-text-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-input border border-line bg-white text-base text-text"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary w-full mt-2 disabled:opacity-60"
              >
                {isSubmitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign in & continue'
                  : 'Create account & continue'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-line-soft space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-text-2">
                <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>
                  Working authentication prototype backed by server sessions. Mobile OTP verification requires an SMS gateway key in production.
                </span>
              </div>

              <div className="p-3 rounded-input bg-surface border border-line-soft flex items-center justify-between gap-2">
                <div className="text-xs text-text-2">
                  <strong className="text-text block">Testing Operations Desk?</strong>
                  Prefill staff credentials to test `/admin/cabs`
                </div>
                <button
                  type="button"
                  onClick={handleFillOpsDemo}
                  className="min-h-[36px] px-3 rounded-btn border border-line bg-white hover:border-text text-xs font-semibold text-text shrink-0 cursor-pointer"
                >
                  Use Ops Demo
                </button>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-text-2">
            Want to go back?{' '}
            <Link to="/cabs" className="text-accent font-semibold underline">
              Return to Private Cab Booking
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AuthPage;
