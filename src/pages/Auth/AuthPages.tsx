import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { submitOwnerApplication } from '../../services/firestoreService';
import { isValidPhone } from '../../utils/dateUtils';

export const LoginPage: React.FC<{ isAdminPortal?: boolean }> = ({ isAdminPortal = false }) => {
  const { t } = useLanguage();
  const { signInWithGoogle, loginWithEmail, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
      navigate(isAdminPortal ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await loginWithEmail(email, password);
      navigate(isAdminPortal ? '/admin' : '/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed.';
      if (msg.includes('operation-not-allowed')) {
        setError('Email/Password sign-in is not yet enabled in Firebase Console. Use "Continue with Google" below or enable Email/Password in Firebase Authentication.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      setError('Enter your email address first to receive a password reset link.');
      return;
    }
    setError('');
    try {
      await resetPassword(email);
      setInfo(t('auth.resetSent'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-8 space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl bg-[#0B2545] text-[#F7C443] flex items-center justify-center mx-auto mb-3">
            {isAdminPortal ? <ShieldCheck className="w-6 h-6" /> : <Building2 className="w-6 h-6" />}
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B2545]">
            {isAdminPortal ? 'Administrator Sign In' : t('auth.loginTitle')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isAdminPortal
              ? 'Authorized Bannu Hotel Stay System administrators only.'
              : `${t('brand.name')} — ${t('brand.tagline')}`}
          </p>
        </div>

        {/* Role Portal Guidance Strip */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl text-[11px] font-semibold text-center">
          <Link
            to="/login"
            className={`py-1.5 rounded-lg transition-colors ${
              !isAdminPortal ? 'bg-white text-[#0B2545] shadow-xs font-bold' : 'text-slate-600 hover:text-[#0B2545]'
            }`}
          >
            Traveller
          </Link>
          <Link
            to="/owner/apply"
            className="py-1.5 rounded-lg text-slate-600 hover:text-[#0B2545] transition-colors"
          >
            Hotel Owner
          </Link>
          <Link
            to="/admin/login"
            className={`py-1.5 rounded-lg transition-colors ${
              isAdminPortal ? 'bg-white text-[#0B2545] shadow-xs font-bold' : 'text-slate-600 hover:text-[#0B2545]'
            }`}
          >
            Admin Portal
          </Link>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-bold text-[#0B2545] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <span className="w-5 h-5 rounded-full bg-[#0B2545] text-white text-xs flex items-center justify-center font-bold">
            G
          </span>
          <span>{t('auth.googleBtn')}</span>
        </button>

        <div className="relative text-center">
          <div className="border-t border-slate-200" />
          <span className="bg-white px-3 text-xs text-slate-400 relative -top-2.5">or email</span>
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('auth.emailLabel')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full ps-9 pe-3 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700">{t('auth.passwordLabel')}</label>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold text-[#0B2545] hover:underline"
              >
                {t('auth.forgotPassword')}
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full ps-9 pe-10 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute end-3 top-2.5 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}
          {info && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-[#0B2545] text-white font-bold text-sm hover:bg-[#133A68] transition-colors cursor-pointer"
          >
            {busy ? t('common.loading') : t('nav.login')}
          </button>
        </form>

        {!isAdminPortal && (
          <p className="text-center text-xs text-slate-600">
            New to Bannu Hotel Stay System?{' '}
            <Link to="/register" className="font-bold text-[#0B2545] hover:underline">
              {t('nav.register')}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { t } = useLanguage();
  const { signInWithGoogle, registerWithEmail } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-up failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      await registerWithEmail(fullName, email, password, phone);
      setCreated(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      if (msg.includes('operation-not-allowed')) {
        setError('Email/Password provider is not enabled yet in Firebase Console. Please use "Continue with Google" above.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-8 space-y-5">
        <div className="text-center">
          <h1 className="font-display text-2xl font-extrabold text-[#0B2545]">
            {t('auth.registerTitle')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t('brand.name')} — {t('brand.tagline')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-bold text-[#0B2545] flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <span className="w-5 h-5 rounded-full bg-[#0B2545] text-white text-xs flex items-center justify-center font-bold">
            G
          </span>
          <span>{t('auth.googleBtn')}</span>
        </button>

        {created ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-2">
            <div className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Account Created — Verification Email Sent
            </div>
            <p>
              Please check your inbox and verify your email address, then click below to enter your dashboard.
            </p>
            <Link
              to="/dashboard"
              className="inline-block px-4 py-2 rounded-lg bg-[#0B2545] text-white font-semibold"
            >
              Continue to Dashboard
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('auth.nameLabel')}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('auth.phoneLabel')}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 3XX XXXXXXX"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('auth.emailLabel')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('auth.passwordLabel')}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full ps-3 pe-10 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute end-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-[#F7C443] text-[#0B2545] font-bold text-sm hover:bg-[#E5B22E] cursor-pointer"
            >
              {busy ? t('common.loading') : t('nav.register')}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#0B2545] hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </div>
  );
};

export const OwnerApplyPage: React.FC = () => {
  const { firebaseUser, userProfile, isVerified } = useAuth();
  const [hotelName, setHotelName] = useState('');
  const [hotelAddress, setHotelAddress] = useState('');
  const [area, setArea] = useState('Circular Road');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!firebaseUser || !isVerified) {
      setError('Please sign in with a verified account first.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid contact phone number.');
      return;
    }
    setBusy(true);
    try {
      await submitOwnerApplication({
        userId: firebaseUser.uid,
        applicantName: userProfile?.fullName || firebaseUser.displayName || 'Applicant',
        applicantEmail: firebaseUser.email || '',
        hotelName,
        hotelAddress,
        area,
        phone,
        notes,
        proofDocumentUrls: [],
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] py-10 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-8 space-y-5">
        <h1 className="font-display text-2xl font-extrabold text-[#0B2545]">
          Hotel Owner Application
        </h1>
        <p className="text-sm text-slate-600">
          Apply to manage your hotel property on Bannu Hotel Stay System. Our administrators review and verify every application before granting management access.
        </p>

        {/* Applicant Readiness Checklist */}
        <div className="rounded-xl bg-[#F4F7FB] border border-slate-200 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B2545]">
            <ClipboardCheck className="w-4 h-4 text-[#F7C443]" />
            <span>Verification Checklist</span>
          </div>
          <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
            <li>Use a verified email account so booking alerts reach your hotel desk.</li>
            <li>Provide your exact Bannu street address and nearest landmark.</li>
            <li>Include an active phone or WhatsApp number for guest confirmation calls.</li>
          </ul>
        </div>

        {!firebaseUser ? (
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <p className="text-sm text-slate-700">Sign in first to submit your hotel owner application.</p>
            <Link
              to="/login"
              className="inline-block px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold"
            >
              Sign In
            </Link>
          </div>
        ) : done ? (
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
            <div className="font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              Application Submitted
            </div>
            <p className="text-xs text-emerald-800">
              Your application is pending administrator review. You can track its status from your Customer Dashboard.
            </p>
            <Link
              to="/dashboard"
              className="inline-block px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
            >
              Go to Dashboard
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hotel Name</label>
              <input
                type="text"
                required
                value={hotelName}
                onChange={(e) => setHotelName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Area in Bannu</label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone / WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Hotel Street Address</label>
              <input
                type="text"
                required
                value={hotelAddress}
                onChange={(e) => setHotelAddress(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Additional Details / Proof Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mention your role at the hotel, number of rooms, etc."
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#F7C443] text-[#0B2545] font-bold text-sm hover:bg-[#E5B22E] cursor-pointer"
            >
              {busy ? 'Submitting...' : 'Submit Owner Application'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
