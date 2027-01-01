import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Button, PageHeader } from '../components/ui';

export default function LoginPage() {
  const { databaseConfigured, setUser } = useAuth();
  const { lang } = useLanguage();
  const isMr = lang === 'mr';
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(name, email, password);
      setUser(res.user);
      if (res.user.role === 'officer' || res.user.role === 'admin') {
        navigate('/officer');
      } else {
        navigate('/reports');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md space-y-5">
      <PageHeader
        title={
          mode === 'login'
            ? isMr
              ? 'साइन इन'
              : 'Sign in'
            : isMr
              ? 'नागरिक खाते तयार करा'
              : 'Create citizen account'
        }
        lead={
          isMr
            ? 'खात्यांसाठी एन्क्रिप्टेड पासवर्ड, httpOnly कुकी आणि CSRF सुरक्षा वापरली जाते.'
            : 'Accounts use hashed passwords, httpOnly session cookies, and CSRF protection.'
        }
      />

      {!databaseConfigured && (
        <div
          role="note"
          className="border-l-4 border-warning bg-warning-bg px-4 py-3 text-sm text-ink rounded"
        >
          <strong className="font-semibold text-warning">
            {isMr ? 'डेटाबेस अद्याप जोडलेला नाही:' : 'Database not connected yet:'}
          </strong>{' '}
          {isMr
            ? 'सध्या हे पोर्टल केवळ वाचण्यायोग्य CSV नोंदी दाखवते. Vercel मध्ये DATABASE_URL, DIRECT_URL आणि JWT_SECRET जोडल्यावर लॉगिन सक्रिय होईल.'
            : 'This deployment is currently serving read-only CSV records. Once DATABASE_URL, DIRECT_URL, and JWT_SECRET are set in Vercel, sign-in, citizen reports, and officer review activate automatically.'}
        </div>
      )}

      <div className="flex border border-line rounded overflow-hidden w-fit">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError('');
          }}
          className={`min-h-[44px] px-4 py-1.5 text-sm font-semibold ${
            mode === 'login'
              ? 'bg-river text-white dark:text-[#0E1A21]'
              : 'bg-surface text-muted hover:bg-subtle'
          }`}
        >
          {isMr ? 'साइन इन' : 'Sign in'}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError('');
          }}
          className={`min-h-[44px] px-4 py-1.5 text-sm font-semibold border-l border-line ${
            mode === 'register'
              ? 'bg-river text-white dark:text-[#0E1A21]'
              : 'bg-surface text-muted hover:bg-subtle'
          }`}
        >
          {isMr ? 'नोंदणी करा' : 'Register'}
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        aria-disabled={!databaseConfigured}
        className="border border-line bg-surface rounded p-5 space-y-4 shadow-soft"
      >
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="block text-sm font-semibold text-ink mb-1">
              {isMr ? 'पूर्ण नाव' : 'Full name'}
            </label>
            <input
              id="auth-name"
              type="text"
              required
              minLength={2}
              disabled={!databaseConfigured || submitting}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-base bg-canvas border border-line rounded disabled:opacity-60"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-sm font-semibold text-ink mb-1">
            {isMr ? 'ईमेल पत्ता' : 'Email address'}
          </label>
          <input
            id="auth-email"
            type="email"
            required
            disabled={!databaseConfigured || submitting}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 text-base bg-canvas border border-line rounded disabled:opacity-60"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="block text-sm font-semibold text-ink mb-1">
            {isMr ? 'पासवर्ड' : 'Password'}{' '}
            {mode === 'register' ? (isMr ? '(किमान 8 अक्षरे)' : '(minimum 8 characters)') : ''}
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={mode === 'register' ? 8 : 1}
            disabled={!databaseConfigured || submitting}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 text-base bg-canvas border border-line rounded disabled:opacity-60"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-critical font-medium">
            {error}
          </p>
        )}

        <Button type="submit" disabled={!databaseConfigured || submitting} className="w-full">
          {submitting
            ? isMr
              ? 'कृपया थांबा...'
              : 'Please wait...'
            : mode === 'login'
              ? isMr
                ? 'साइन इन'
                : 'Sign in'
              : isMr
                ? 'नागरिक खाते तयार करा'
                : 'Create citizen account'}
        </Button>
      </form>
    </div>
  );
}
