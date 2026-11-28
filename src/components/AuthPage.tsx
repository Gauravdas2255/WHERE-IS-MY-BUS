import React, { useMemo, useState } from 'react';
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Account, UserRole } from '../types/transit';
import { getCompanyOwnerRosters } from '../utils/fleetRegistry';

type AuthMode = 'login' | 'signup' | 'reset';

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)', short: 'IN +91' },
  { code: '+1', label: 'USA / Canada (+1)', short: 'US +1' },
  { code: '+44', label: 'United Kingdom (+44)', short: 'UK +44' },
  { code: '+971', label: 'UAE (+971)', short: 'AE +971' },
  { code: '+977', label: 'Nepal (+977)', short: 'NP +977' },
  { code: '+880', label: 'Bangladesh (+880)', short: 'BD +880' },
  { code: '+94', label: 'Sri Lanka (+94)', short: 'LK +94' },
  { code: '+65', label: 'Singapore (+65)', short: 'SG +65' },
  { code: '+61', label: 'Australia (+61)', short: 'AU +61' },
  { code: '+49', label: 'Germany (+49)', short: 'DE +49' },
  { code: '+33', label: 'France (+33)', short: 'FR +33' },
  { code: '+81', label: 'Japan (+81)', short: 'JP +81' },
  { code: '+966', label: 'Saudi Arabia (+966)', short: 'SA +966' },
];

async function hashPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function normalizePhone(val: string): string {
  return val.replace(/\D/g, '');
}

function matchesIdentifier(acc: Account, identifier: string): boolean {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) return acc.email === trimmed.toLowerCase();
  const inputDigits = normalizePhone(trimmed);
  if (!inputDigits) return false;
  const savedDigits = acc.phoneDigits || normalizePhone(acc.phone);
  if (!savedDigits) return false;
  return savedDigits === inputDigits || (inputDigits.length >= 7 && savedDigits.endsWith(inputDigits));
}

export const AuthPage: React.FC = () => {
  const { setAccount, setActivePage, language, authPrompt, authRole, setAuthRole, authMode, setAuthMode } = useApp();
  const hi = language === 'hi';

  const [mode, setMode] = useState<AuthMode>(authMode);
  const [message, setMessage] = useState<{ text: string; type: 'error' | 'success' } | null>(null);

  // Login / Reset state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Signup state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>(authRole || 'Passenger');
  const ownerRosters = useMemo(() => getCompanyOwnerRosters(), []);
  const [driverCompany, setDriverCompany] = useState<string>(
    () => ownerRosters[0]?.companyName || 'Jharkhand Express Fleet'
  );
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);

  React.useEffect(() => {
    setMode(authMode);
    setMessage(null);
  }, [authMode]);

  React.useEffect(() => {
    if (authRole) {
      setRole(authRole);
      setMessage(null);
    }
  }, [authRole]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    let saved: Account | null = null;
    try {
      saved = JSON.parse(localStorage.getItem('wmb-account') || 'null');
    } catch {
      saved = null;
    }

    if (!saved) {
      setMessage({
        type: 'error',
        text: hi ? 'कोई खाता नहीं मिला। कृपया पहले साइन अप करें या त्वरित डेमो लॉगिन का उपयोग करें।' : 'No account found. Please sign up or use Quick Demo login.',
      });
      return;
    }

    const hash = await hashPassword(password);
    if (!matchesIdentifier(saved, identifier) || hash !== saved.passwordHash) {
      setMessage({
        type: 'error',
        text: hi ? 'ईमेल/फ़ोन या पासवर्ड गलत है।' : 'Incorrect email/phone or password.',
      });
      return;
    }

    const targetRole = authRole || saved.role || 'Passenger';
    const savedCompany =
      saved.companyName || localStorage.getItem(`wmb-driver-company:${saved.email}`) || undefined;
    setAccount({ ...saved, role: targetRole, companyName: savedCompany });
    setActivePage('workspace');
  };

  const handleDemoRoleLogin = async (targetRole: UserRole) => {
    setMessage(null);
    let demoAccount: Account;
    if (targetRole === 'Driver') {
      const storedDemoCompany =
        localStorage.getItem('wmb-driver-company:driver@whereismybus.in') ||
        'Jharkhand Express Fleet';
      demoAccount = {
        name: hi ? 'राजेश कुमार (चालक)' : 'Rajesh Kumar (Driver)',
        email: 'driver@whereismybus.in',
        phone: '+91 98765 11223',
        phoneDigits: '919876511223',
        role: 'Driver',
        passwordHash: await hashPassword('driver123'),
        companyName: storedDemoCompany,
      };
    } else if (targetRole === 'Operator') {
      demoAccount = {
        name: hi ? 'अमित वर्मा (संचालक)' : 'Amit Verma (Operator)',
        email: 'operator@whereismybus.in',
        phone: '+91 98765 33445',
        phoneDigits: '919876533445',
        role: 'Operator',
        passwordHash: await hashPassword('operator123'),
      };
    } else if (targetRole === 'Admin') {
      demoAccount = {
        name: hi ? 'सुपर एडमिन' : 'Super Admin',
        email: 'admin@whereismybus.in',
        phone: '+91 98765 99887',
        phoneDigits: '919876599887',
        role: 'Admin',
        passwordHash: await hashPassword('admin123'),
      };
    } else {
      demoAccount = {
        name: hi ? 'आरव शर्मा (यात्री)' : 'Aarav Sharma',
        email: 'passenger@whereismybus.in',
        phone: '+91 98765 43210',
        phoneDigits: '919876543210',
        role: 'Passenger',
        passwordHash: await hashPassword('passenger123'),
      };
    }
    setAccount(demoAccount);
    setActivePage('workspace');
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const trimmedName = name.trim();
    const localDigits = normalizePhone(phone);
    const codeDigits = normalizePhone(countryCode);
    const phoneDigits = `${codeDigits}${localDigits}`;

    if (!trimmedName) {
      setMessage({ type: 'error', text: hi ? 'कृपया अपना पूरा नाम दर्ज करें।' : 'Please enter your full name.' });
      return;
    }
    if (localDigits.length < 7 || localDigits.length > 15) {
      setMessage({
        type: 'error',
        text: hi ? '7 से 15 अंकों का मान्य मोबाइल नंबर दर्ज करें।' : 'Enter a valid 7–15 digit mobile number.',
      });
      return;
    }
    if (password.length < 6) {
      setMessage({
        type: 'error',
        text: hi ? 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' : 'Password must be at least 6 characters.',
      });
      return;
    }
    if (password !== confirmPassword) {
      setMessage({ type: 'error', text: hi ? 'पासवर्ड मेल नहीं खाते।' : 'Passwords do not match.' });
      return;
    }

    const nextAccount: Account = {
      name: trimmedName,
      email: email.trim().toLowerCase(),
      phone: `${countryCode} ${phone.trim()}`,
      phoneDigits,
      role,
      passwordHash: await hashPassword(password),
      ...(role === 'Driver' ? { companyName: driverCompany } : {}),
    };

    if (role === 'Driver' && driverCompany) {
      localStorage.setItem(`wmb-driver-company:${nextAccount.email}`, driverCompany);
    }

    setAccount(nextAccount);
    setActivePage('workspace');
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    let saved: Account | null = null;
    try {
      saved = JSON.parse(localStorage.getItem('wmb-account') || 'null');
    } catch {
      saved = null;
    }

    if (!saved || !matchesIdentifier(saved, identifier)) {
      setMessage({
        type: 'error',
        text: hi ? 'इस ब्राउज़र में कोई मेल खाता खाता नहीं मिला।' : 'No matching account found in this browser.',
      });
      return;
    }

    if (password.length < 6) {
      setMessage({
        type: 'error',
        text: hi ? 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।' : 'Password must be at least 6 characters.',
      });
      return;
    }

    saved.passwordHash = await hashPassword(password);
    localStorage.setItem('wmb-account', JSON.stringify(saved));
    setPassword('');
    setMode('login');
    setMessage({
      type: 'success',
      text: hi ? 'पासवर्ड अपडेट हो गया। अब लॉग इन करें।' : 'Password updated. You can now log in.',
    });
  };

  return (
    <div className="min-h-[calc(100dvh-140px)] flex items-center justify-center p-4 sm:p-6 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-[900px] rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid md:grid-cols-[0.85fr_1.15fr] shadow-sm">
        {/* Brand Side Panel */}
        <div className="p-6 sm:p-10 bg-gradient-to-br from-[#eaf3ff] via-[#f5f9ff] to-[#eef6e6] dark:from-[#15243a] dark:via-[#17253a] dark:to-[#1d2c20] flex flex-col items-center justify-center text-center space-y-3 sm:space-y-4">
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-white p-2.5 border border-slate-200/80 shadow-sm flex items-center justify-center">
            <img
              src="/assets/aistudio/logo.png_37446751.png"
              alt="Where Is My Bus logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <h2 className="text-xl font-bold text-[#092766] dark:text-white">
            {hi ? 'मेरी बस कहाँ है' : 'Where Is My Bus'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xs leading-relaxed">
            {hi
              ? 'विश्वास के साथ यात्रा करें। हर सफ़र को रियल टाइम में ट्रैक करें।'
              : 'Travel with confidence. Track every journey in real time.'}
          </p>
        </div>

        {/* Form Side Panel */}
        <div className="p-5 sm:p-8 lg:p-10 flex flex-col justify-center min-w-0">
          <div className="inline-grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-6 w-full max-w-[260px]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthMode('login');
                setMessage(null);
              }}
              className={`py-2 text-xs font-bold rounded-lg transition-colors ${
                mode === 'login' || mode === 'reset'
                  ? 'bg-white dark:bg-slate-950 text-[#1769df] dark:text-[#79aaff] shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {hi ? 'लॉग इन' : 'Login'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setAuthMode('signup');
                setMessage(null);
              }}
              className={`py-2 text-xs font-bold rounded-lg transition-colors ${
                mode === 'signup'
                  ? 'bg-white dark:bg-slate-950 text-[#1769df] dark:text-[#79aaff] shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {hi ? 'साइन अप' : 'Sign up'}
            </button>
          </div>

          {authPrompt && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-slate-800 text-xs font-medium text-[#092766] dark:text-blue-200">
              {hi
                ? 'बस ट्रैकिंग शुरू करने के लिए कृपया पहले यात्री अनुभाग में लॉग इन करें।'
                : 'Please log in first to enter the Passenger section and track live buses.'}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold mb-3">
                  {(['Driver', 'Operator', 'Admin', 'Passenger'] as UserRole[]).map((r) => {
                    const isCur = (authRole || 'Passenger') === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setAuthRole(r);
                          setRole(r);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-center transition-colors text-[11px] truncate ${
                          isCur
                            ? 'bg-[#1769df] text-white shadow-xs font-bold'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {r === 'Driver' ? (hi ? 'चालक' : 'Driver') : r === 'Operator' ? (hi ? 'संचालक' : 'Operator') : r === 'Admin' ? (hi ? 'एडमिन' : 'Admin') : (hi ? 'यात्री' : 'Passenger')}
                      </button>
                    );
                  })}
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-[#092766] dark:text-white tracking-tight">
                  {authRole === 'Driver'
                    ? (hi ? 'चालक लॉगिन' : 'Driver Login')
                    : authRole === 'Operator'
                      ? (hi ? 'संचालक लॉगिन' : 'Operator Login')
                      : authRole === 'Admin'
                        ? (hi ? 'एडमिन लॉगिन' : 'Admin Login')
                        : (hi ? 'यात्री लॉगिन' : 'Login')}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {authRole === 'Driver'
                    ? (hi ? 'चालक कंसोल और लाइव बस GPS प्रसारण के लिए लॉगिन करें।' : 'Sign in to access your Driver console and broadcast live GPS.')
                    : authRole === 'Operator'
                      ? (hi ? 'फ्लीट, चालक और समय-सारणी प्रबंधन के लिए लॉगिन करें।' : 'Sign in to manage buses, drivers, and published schedules.')
                      : authRole === 'Admin'
                        ? (hi ? 'सिस्टम एडमिनिस्ट्रेशन और फ्लीट ओवरव्यू के लिए लॉगिन करें।' : 'Sign in to system administration and network controls.')
                        : (hi ? 'अपने खाते में प्रवेश करने के लिए लॉग इन करें।' : 'Sign in to access your workspace and live bus tracking.')}
                </p>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {hi ? 'ईमेल या फ़ोन नंबर' : 'Email or phone number'}
                </span>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="name@example.com or phone"
                    className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {hi ? 'पासवर्ड' : 'Password'}
                </span>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showLoginPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass(!showLoginPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setMessage(null);
                  }}
                  className="text-xs font-semibold text-[#1769df] dark:text-[#79aaff] hover:underline"
                >
                  {hi ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
                </button>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#9ed14a] hover:bg-[#90c43d] text-[#10203b] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>
                  {authRole === 'Driver'
                    ? (hi ? 'चालक के रूप में लॉगिन करें' : 'Login as Driver')
                    : authRole === 'Operator'
                      ? (hi ? 'संचालक के रूप में लॉगिन करें' : 'Login as Operator')
                      : authRole === 'Admin'
                        ? (hi ? 'एडमिन के रूप में लॉगिन करें' : 'Login as Admin')
                        : (hi ? 'लॉग इन करें' : 'Login')}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => handleDemoRoleLogin(authRole || 'Passenger')}
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors"
              >
                {hi
                  ? `त्वरित डेमो ${authRole === 'Driver' ? 'चालक' : authRole === 'Operator' ? 'संचालक' : authRole === 'Admin' ? 'एडमिन' : 'यात्री'} लॉगिन`
                  : `Quick Demo ${authRole || 'Passenger'} Login`}
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-[#092766] dark:text-white tracking-tight">
                  {hi ? 'पासवर्ड रीसेट करें' : 'Reset password'}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {hi
                    ? 'अपने खाते का ईमेल या फ़ोन नंबर दर्ज करें और नया पासवर्ड चुनें।'
                    : 'Enter your account email or phone and choose a new password.'}
                </p>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {hi ? 'ईमेल या फ़ोन नंबर' : 'Email or phone number'}
                </span>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com or phone"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {hi ? 'नया पासवर्ड' : 'New password'}
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a new password"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                />
              </label>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#9ed14a] hover:bg-[#90c43d] text-[#10203b] font-bold text-sm transition-colors"
              >
                {hi ? 'पासवर्ड रीसेट करें' : 'Reset password'}
              </button>

              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-xs font-semibold text-[#1769df] dark:text-[#79aaff] hover:underline"
              >
                ← {hi ? 'लॉग इन पर वापस जाएँ' : 'Back to login'}
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#092766] dark:text-white tracking-tight">
                  {hi ? 'खाता बनाएँ' : 'Create account'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {hi ? 'Where Is My Bus का उपयोग शुरू करें।' : 'Sign up to start using Where Is My Bus.'}
                </p>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {hi ? 'पूरा नाम' : 'Full name'}
                </span>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {hi ? 'ईमेल' : 'Email'}
                </span>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                  />
                </div>
              </label>

              <div className="space-y-1">
                <label htmlFor="signup-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {hi ? 'मोबाइल नंबर' : 'Mobile number'}
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label={hi ? 'देश कोड चुनें' : 'Select country code'}
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="h-10 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df] shrink-0"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.short}
                      </option>
                    ))}
                  </select>
                  <div className="relative flex-1 min-w-0">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="signup-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98765 43210"
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {hi ? 'पासवर्ड' : 'Password'}
                  </span>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full h-10 pl-3 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {hi ? 'पुष्टि करें' : 'Confirm'}
                  </span>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full h-10 pl-3 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                      aria-label={showConfirmPass ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {hi ? 'उद्देश्य चुनें' : 'Workspace Role'}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['Passenger', 'Driver', 'Operator', 'Admin'] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition-colors ${
                        role === r
                          ? 'border-[#1769df] bg-blue-50 dark:bg-slate-800 text-[#1769df] dark:text-[#79aaff]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      {r === 'Driver'
                        ? hi
                          ? 'चालक'
                          : 'Driver'
                        : r === 'Operator'
                          ? hi
                            ? 'संचालक'
                            : 'Operator'
                          : r === 'Admin'
                            ? hi
                              ? 'एडमिन'
                              : 'Admin'
                            : hi
                              ? 'यात्री'
                              : 'Passenger'}
                    </button>
                  ))}
                </div>
              </div>

              {role === 'Driver' && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {hi ? 'कंपनी या बस मालिक चुनें' : 'Select Company / Owner Name'}
                  </span>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={driverCompany}
                      onChange={(e) => setDriverCompany(e.target.value)}
                      className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#1769df]"
                    >
                      {ownerRosters.map((opt) => (
                        <option key={opt.companyName} value={opt.companyName}>
                          {opt.companyName} ({hi ? 'मालिक:' : 'Owner:'} {opt.ownerName})
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#9ed14a] hover:bg-[#90c43d] text-[#10203b] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{hi ? 'खाता बनाएँ' : 'Create account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {message && (
            <p
              className={`mt-3 text-xs font-semibold text-center ${
                message.type === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
              role="alert"
            >
              {message.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
