import React, { useState, useEffect, useRef } from 'react';
import CareerHero from './CareerHero.jsx';
import LandingPage from './LandingPage.jsx';

const API_BASE = '/api';

const STAGES = [
  { key: 'SAVED', label: 'Trying to Apply (Saved)', short: 'Trying to Apply', color: '#94a3b8' },
  { key: 'APPLIED', label: 'Applied', short: 'Applied', color: '#0ea5e9' },
  { key: 'INTERVIEW', label: 'Interviewing', short: 'Interviewing', color: '#f59e0b' },
  { key: 'OFFER', label: 'Offer Received', short: 'Offer Received', color: '#10b981' }
];

const COUNTRIES = [
  { code: 'ALL', flag: '🌐', name: 'All Countries', cities: ['All Cities'] },
  { code: 'IN', flag: '🇮🇳', name: 'India', cities: ['All Cities', 'Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Chennai', 'New Delhi', 'Noida', 'Gurugram'] },
  { code: 'AE', flag: '🇦🇪', name: 'United Arab Emirates', cities: ['All Cities', 'Dubai', 'Abu Dhabi', 'Sharjah'] },
  { code: 'SA', flag: '🇸🇦', name: 'Saudi Arabia', cities: ['All Cities', 'Riyadh', 'Jeddah', 'Dammam'] },
  { code: 'US', flag: '🇺🇸', name: 'United States', cities: ['All Cities', 'New York', 'San Francisco', 'Seattle', 'Austin', 'Boston'] },
  { code: 'GB', flag: '🇬🇧', name: 'United Kingdom', cities: ['All Cities', 'London', 'Manchester', 'Birmingham', 'Edinburgh'] },
  { code: 'DE', flag: '🇩🇪', name: 'Germany', cities: ['All Cities', 'Berlin', 'Munich', 'Frankfurt', 'Hamburg'] },
  { code: 'CA', flag: '🇨🇦', name: 'Canada', cities: ['All Cities', 'Toronto', 'Vancouver', 'Montreal', 'Ottawa'] },
  { code: 'SG', flag: '🇸🇬', name: 'Singapore', cities: ['All Cities', 'Singapore'] },
  { code: 'AU', flag: '🇦🇺', name: 'Australia', cities: ['All Cities', 'Sydney', 'Melbourne', 'Brisbane', 'Perth'] }
];

const SINGLE_CITY_OPTIONS = [
  'Bengaluru', 'Mumbai', 'Hyderabad', 'Pune', 'Chennai', 'New Delhi', 'Noida', 'Gurugram',
  'Dubai', 'Abu Dhabi', 'Riyadh', 'New York', 'San Francisco', 'London', 'Berlin', 'Singapore', 'Toronto', 'Sydney'
];

const COMPANY_SUGGESTIONS = [
  'Infosys', 'TCS', 'Wipro', 'Accenture', 'Cognizant', 'Oracle', 'Amazon',
  'Emirates Group', 'Noon', 'Careem', 'JPMorgan Chase', 'Goldman Sachs', 'Microsoft', 'IBM', 'Google', 'SAP'
];

const ROLE_SUGGESTIONS = [
  'Java Developer', 'Full-Stack Developer', 'Cloud Engineer', 'DevOps Engineer',
  'Data Analyst', 'Financial Analyst', 'HR Manager', 'Operations Manager',
  'Sales Executive', 'Digital Marketing Specialist', 'Business Analyst', 'Customer Success Manager'
];

function toEnglishTitleCase(text) {
  if (!text) return '';
  const minor = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'from', 'by', 'of', 'in', 'with', 'as', 'about', 'into']);
  const acronyms = new Set(['IT', 'HR', 'AI', 'QA', 'SRE', 'MNC', 'MNCS', 'USA', 'UK', 'UAE']);
  return text.split('\n').map(line =>
    line.split(/(\s+)/).map((part, idx) => {
      if (/^\s+$/.test(part) || !part) return part;
      const lettersOnly = part.replace(/[^a-zA-Z]/g, '').toUpperCase();
      if (acronyms.has(lettersOnly)) return part.toUpperCase();
      const lower = part.toLowerCase();
      if (idx > 0 && minor.has(lower.replace(/[^a-z]/g, ''))) return lower;
      return part.charAt(0).toUpperCase() + part.slice(1);
    }).join('')
  ).join('\n');
}

function BrandLogo({ size = 38 }) {
  const svgNs = ['http://', 'www.w3.org', '/2000/svg'].join('');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns={svgNs} style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id="cloudGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#cloudGrad)" />
      <path d="M19.5 42.5H44.5C49.7467 42.5 54 38.2467 54 33C54 28.0574 50.226 23.9963 45.3982 23.5419C43.6213 17.4601 38.0044 13 31.3333 13C23.2332 13 16.6667 19.5665 16.6667 27.6667C16.6667 28.1286 16.688 28.5855 16.7297 29.0363C13.4894 30.2194 11.1667 33.3371 11.1667 37C11.1667 40.0376 13.6291 42.5 16.6667 42.5H19.5Z" stroke="white" strokeWidth="3.2" strokeLinecap="round" stroke-linejoin="round" />
      <path d="M26.5 32.5L30.5 36.5L39 28" stroke="white" strokeWidth="3.5" strokeLinecap="round" stroke-linejoin="round" />
    </svg>
  );
}

function generateCaptchaCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

function AutocompleteInput({ value, onChange, placeholder, suggestions, required }) {
  const [open, setOpen] = useState(false);
  const filtered = suggestions.filter(s =>
    s.toLowerCase().includes(value.toLowerCase()) && s.toLowerCase() !== value.toLowerCase()
  );

  return (
    <div className="autocomplete-wrap">
      <input
        value={value}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 160)}
        onChange={e => { onChange(e.target.value); setOpen(true); }}
      />
      {open && filtered.length > 0 && (
        <div className="suggestions-menu">
          {filtered.map((item, idx) => (
            <div key={idx} className="suggestion-item" onMouseDown={() => { onChange(item); setOpen(false); }}>
              {item}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    localStorage.removeItem('ct_user');
    return null;
  });

  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [pendingTabAfterLogin, setPendingTabAfterLogin] = useState('discover');

  useEffect(() => {
    window.scrollTo(0, 0);
    const syncExactViewportHeight = () => {
      const rootEl = document.getElementById('root');
      if (rootEl) {
        rootEl.style.zoom = '1';
        rootEl.style.minHeight = `${window.innerHeight}px`;
        if (rootEl.firstElementChild) {
          rootEl.firstElementChild.style.minHeight = `${window.innerHeight}px`;
        }
      }
      document.documentElement.style.zoom = '1';
      document.body.style.zoom = '1';
    };
    syncExactViewportHeight();
    window.addEventListener('resize', syncExactViewportHeight);
    return () => window.removeEventListener('resize', syncExactViewportHeight);
  }, []);

  const [selectedCountryCode, setSelectedCountryCode] = useState('ALL');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const currentCountry = COUNTRIES.find(c => c.code === selectedCountryCode) || COUNTRIES[0];

  const [toastMsg, setToastMsg] = useState('');
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 1500);
  };

  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ fullName: '', mobileNumber: '', email: '', password: '', confirmPassword: '', newPassword: '', captchaInput: '' });
  const [captchaCode, setCaptchaCode] = useState(() => generateCaptchaCode());
  const [fieldErrors, setFieldErrors] = useState({});
  const [authSuccess, setAuthSuccess] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('discover');
  const [stageFilter, setStageFilter] = useState('ALL');

  const [accountOpen, setAccountOpen] = useState(false);
  const [showChangePasswordBox, setShowChangePasswordBox] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportForm, setSupportForm] = useState({ subject: '', message: '' });
  const [supportSent, setSupportSent] = useState(false);
  const [selectedJobDetail, setSelectedJobDetail] = useState(null);

  const [accountCountry, setAccountCountry] = useState('India');
  const [profileForm, setProfileForm] = useState({ fullName: '', targetRole: '', preferredLocation: 'Bengaluru', newPassword: '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  const [adminData, setAdminData] = useState({ totalUsers: 0, totalJobs: 0, totalAiQueries: 0, users: [], aiLogs: [] });
  const [adminSubTab, setAdminSubTab] = useState('users');

  const [companyFilter, setCompanyFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [domainFilter, setDomainFilter] = useState('ALL');
  const [hiringCompanies, setHiringCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);

  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ company: '', role: '', status: 'SAVED', location: 'Bengaluru' });

  const [chatOpen, setChatOpen] = useState(false);
  const [chatStep, setChatStep] = useState('ASK_NAME');
  const [verifiedName, setVerifiedName] = useState('');
  const [verifiedMobile, setVerifiedMobile] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [messages, setMessages] = useState([
    { sender: 'ai', text: '👋 Hello! Welcome to CloudTrack AI Assistant. I answer questions strictly about job openings, roles, and hiring companies.\n\nTo begin, please enter your full name:', showExploreBtn: false }
  ]);
  const [input, setInput] = useState('');
  const chatBodyRef = useRef(null);
  const chatContainerRef = useRef(null);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages, loadingAi, chatOpen]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (chatOpen && chatContainerRef.current && !chatContainerRef.current.contains(e.target)) {
        setChatOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [chatOpen]);

  const authHeaders = () => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${user?.token}` });

  const openAuthGate = (mode = 'login', targetTab = 'discover') => {
    switchAuthMode(mode);
    setPendingTabAfterLogin(targetTab);
    setShowAuthScreen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogoNavigateHome = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setAccountOpen(false);
    setShowChangePasswordBox(false);
    setSupportOpen(false);
    setSelectedJobDetail(null);
    setChatOpen(false);

    if (!user) {
      setShowAuthScreen(false);
      return;
    }

    setActiveTab('discover');
    setStageFilter('ALL');
    setSearch('');
    setCompanyFilter('');
    setRoleFilter('');
    setDomainFilter('ALL');
    setSelectedCountryCode('ALL');
    setSelectedCity('All Cities');
    setCurrentPage(1);
    searchLiveJobs('', '', 'ALL', '', '');
  };

  const refreshCaptcha = () => {
    setCaptchaCode(generateCaptchaCode());
    setAuthForm(prev => ({ ...prev, captchaInput: '' }));
  };

  const switchAuthMode = (mode) => {
    setAuthMode(mode);
    setAuthForm({ fullName: '', mobileNumber: '', email: '', password: '', confirmPassword: '', newPassword: '', captchaInput: '' });
    setFieldErrors({});
    setAuthSuccess('');
    refreshCaptcha();
  };

  const validateSingleField = (fieldName, values = authForm) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let msg = '';
    if (fieldName === 'fullName' && authMode === 'signup') {
      if (!values.fullName.trim()) msg = 'Enter Your Full Name.';
      else if (values.fullName.trim().length < 2) msg = 'Full Name Must Be at Least 2 Characters.';
    }
    if (fieldName === 'mobileNumber' && authMode === 'signup') {
      if (!values.mobileNumber.trim()) msg = 'Enter Your 10-Digit Mobile Number.';
      else if (!/^\d{10}$/.test(values.mobileNumber.trim())) msg = 'Enter a Valid 10-Digit Mobile Number.';
    }
    if (fieldName === 'email') {
      if (!values.email.trim()) msg = 'Enter Your Email Address.';
      else if (!emailRegex.test(values.email.trim())) msg = 'Enter a Valid Email Address.';
    }
    if (fieldName === 'password' && authMode !== 'reset') {
      if (!values.password) msg = 'Enter Your Password.';
      else if (values.password.length < 6) msg = 'Password Must Be at Least 6 Characters.';
    }
    if (fieldName === 'confirmPassword' && authMode === 'signup') {
      if (!values.confirmPassword) msg = 'Re-Enter Your Password.';
      else if (values.confirmPassword !== values.password) msg = 'Passwords Do Not Match.';
    }
    if (fieldName === 'newPassword' && authMode === 'reset') {
      if (!values.newPassword) msg = 'Enter a New Password.';
      else if (values.newPassword.length < 6) msg = 'Password Must Be at Least 6 Characters.';
    }
    if (fieldName === 'captchaInput' && authMode !== 'reset') {
      if (!values.captchaInput.trim()) msg = 'Enter the Captcha Code.';
      else if (values.captchaInput.trim().toUpperCase() !== captchaCode) msg = 'Captcha Is Wrong.';
    }
    setFieldErrors(prev => ({ ...prev, [fieldName]: msg }));
    return msg;
  };
  const loadJobs = (notify = false) => {
    if (!user?.token || user?.role === 'ADMIN') return;
    fetch(`${API_BASE}/jobs`, { headers: authHeaders() })
      .then(r => { if (r.status === 401 || r.status === 403) { logout(); return []; } return r.json(); })
      .then(data => { if (Array.isArray(data)) setJobs(data); if (notify) showToast('List Is Refreshed'); })
      .catch(() => {});
  };

  const loadAdminDatabase = (notify = false) => {
    if (!user?.token) return;
    fetch(`${API_BASE}/auth/admin/database`, { headers: authHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data) setAdminData(data); if (notify) showToast('List Is Refreshed'); })
      .catch(() => {});
  };

  const searchLiveJobs = async (companyVal = companyFilter, roleVal = roleFilter, domainVal = domainFilter, countryVal = '', cityVal = '') => {
    if (!user?.token) return;
    setLoadingCompanies(true);
    try {
      const cleanCountry = countryVal === 'All Countries' ? '' : countryVal;
      const cleanCity = cityVal === 'All Cities' ? '' : cityVal;
      const params = new URLSearchParams({ company: companyVal, role: roleVal, domain: domainVal, country: cleanCountry, city: cleanCity });
      const res = await fetch(`${API_BASE}/companies/search?${params.toString()}`, { headers: authHeaders() });
      const data = await res.json();
      if (Array.isArray(data)) {
        setHiringCompanies(data);
        setCurrentPage(1);
      }
    } catch {}
    finally { setLoadingCompanies(false); }
  };

  const handleLiveSearchSubmit = (e) => {
    e.preventDefault();
    const countryParam = selectedCountryCode === 'ALL' ? '' : currentCountry.name;
    const cityParam = selectedCity === 'All Cities' ? '' : selectedCity;
    searchLiveJobs(companyFilter, roleFilter, domainFilter, countryParam, cityParam);
    showToast(`Showing Openings in ${cityParam || countryParam || 'All Countries'}`);
  };

  const handleNearbyJobOpenings = () => {
    if (!navigator.geolocation) {
      showToast('Location Access Is Not Supported by Your Browser');
      return;
    }
    showToast('Detecting Nearby Job Openings...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let detectedCity = 'Bengaluru';
        let detectedCountry = 'India';
        try {
          const geoHost = ['https://', 'nominatim.', 'openstreetmap.org'].join('');
          const geoRes = await fetch(`${geoHost}/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          const geoData = await geoRes.json();
          detectedCity = geoData?.address?.city || geoData?.address?.town || geoData?.address?.state_district || 'Bengaluru';
          detectedCountry = geoData?.address?.country || 'India';
        } catch {}

        const matchedCountry = COUNTRIES.find(c => c.name.toLowerCase() === detectedCountry.toLowerCase());
        if (matchedCountry) {
          setSelectedCountryCode(matchedCountry.code);
          setSelectedCity(matchedCountry.cities.includes(detectedCity) ? detectedCity : 'All Cities');
        }
        setActiveTab('discover');
        await searchLiveJobs(companyFilter, roleFilter, domainFilter, detectedCountry, detectedCity);
        showToast(`Showing Nearby Job Openings in ${detectedCity}, ${detectedCountry}`);
      },
      () => {
        showToast('Please Allow Location Access to View Nearby Openings');
      }
    );
  };

  useEffect(() => {
    if (user?.token) {
      window.scrollTo(0, 0);
      const rawPref = user.preferredLocation || 'Bengaluru, India';
      const parts = rawPref.split(',');
      const parsedCity = parts[0].split('/')[0].trim();
      const parsedCountry = parts.length > 1 ? parts[1].trim() : '';
      const foundCountryObj = COUNTRIES.find(c =>
        c.code !== 'ALL' && (
          (parsedCountry && c.name.toLowerCase() === parsedCountry.toLowerCase()) ||
          c.cities.some(ct => ct.toLowerCase() === parsedCity.toLowerCase())
        )
      ) || COUNTRIES.find(c => c.code === 'IN');
      const validCities = foundCountryObj.cities.filter(c => c !== 'All Cities');
      const finalCity = validCities.includes(parsedCity) ? parsedCity : validCities[0];
      setAccountCountry(foundCountryObj.name);
      setProfileForm({
        fullName: user.fullName || '',
        targetRole: user.targetRole || 'Software Engineer',
        preferredLocation: finalCity,
        newPassword: ''
      });
      const initCountry = selectedCountryCode === 'ALL' ? '' : currentCountry.name;
      const initCity = selectedCity === 'All Cities' ? '' : selectedCity;
      searchLiveJobs(companyFilter, roleFilter, domainFilter, initCountry, initCity);

      setChatStep('ASK_NAME');
      setVerifiedName('');
      setVerifiedMobile('');
      setMessages([
        {
          sender: 'ai',
          text: '👋 Hello! Welcome to CloudTrack AI Assistant. I Answer Questions About Job Openings, Locations, Roles, and Hiring Companies.\n\nTo Begin, Please Enter Your Full Name:'
        }
      ]);
      if (user.role === 'ADMIN') {
        setActiveTab('admin');
        loadAdminDatabase(false);
      } else {
        loadJobs(false);
        setActiveTab(pendingTabAfterLogin || 'discover');
      }
    }
  }, [user]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthSuccess('');
    const fieldsToCheck = authMode === 'signup'
      ? ['fullName', 'mobileNumber', 'email', 'password', 'confirmPassword', 'captchaInput']
      : authMode === 'reset' ? ['email', 'newPassword'] : ['email', 'password', 'captchaInput'];

    let hasError = false;
    fieldsToCheck.forEach(f => { if (validateSingleField(f, authForm)) hasError = true; });
    if (hasError) {
      if (authForm.captchaInput.trim().toUpperCase() !== captchaCode && authMode !== 'reset') refreshCaptcha();
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === 'reset') {
        const res = await fetch(`${API_BASE}/auth/reset-password`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: authForm.email, newPassword: authForm.newPassword })
        });
        const data = await res.json();
        if (!res.ok) { setFieldErrors(data.fieldErrors || { email: data.error || 'Reset Failed.' }); return; }
        setAuthSuccess(data.message);
        switchAuthMode('login');
      } else {
        const endpoint = authMode === 'signup' ? '/auth/signup' : '/auth/login';
        const payload = authMode === 'admin' ? { email: authForm.email, password: authForm.password, adminOnly: 'true' } : authForm;
        const res = await fetch(`${API_BASE}${endpoint}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) { setFieldErrors(data.fieldErrors || { email: data.error || 'Authentication Failed.' }); refreshCaptcha(); return; }
        setUser(data);
        setShowAuthScreen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch { setFieldErrors({ email: 'Unable to Connect to Server.' }); }
    finally { setAuthLoading(false); }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileErrors({});
    setProfileSavedMsg('');
    const payloadToSend = {
      ...profileForm,
      preferredLocation: `${profileForm.preferredLocation}, ${accountCountry}`,
      newPassword: showChangePasswordBox ? profileForm.newPassword : ''
    };
    const res = await fetch(`${API_BASE}/auth/me`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(payloadToSend) });
    const data = await res.json();
    if (!res.ok) { setProfileErrors(data.fieldErrors || { fullName: 'Update Failed.' }); return; }
    setUser(data);
    const passwordWasChanged = Boolean(showChangePasswordBox && profileForm.newPassword.trim());
    setProfileForm({ ...profileForm, newPassword: '' });
    setShowChangePasswordBox(false);
    setProfileSavedMsg(passwordWasChanged ? 'Password Updated Successfully.' : 'Account Updated Successfully.');
    if (data.role === 'ADMIN') loadAdminDatabase(false);
  };

  const logout = () => {
    localStorage.removeItem('ct_user');
    setUser(null);
    setJobs([]);
    setShowAuthScreen(false);
    setActiveTab('discover');
    setChatStep('ASK_NAME');
    setVerifiedName('');
    setVerifiedMobile('');
    setMessages([{ sender: 'ai', text: '👋 Hello! Welcome to CloudTrack AI Assistant. I answer questions strictly about job openings, roles, and hiring companies.\n\nTo begin, please enter your full name:', showExploreBtn: false }]);
    setAuthForm({ fullName: '', mobileNumber: '', email: '', password: '', confirmPassword: '', newPassword: '', captchaInput: '' });
    setFieldErrors({});
    refreshCaptcha();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addJob = async (e) => {
    e.preventDefault();
    if (user?.role === 'ADMIN') {
      showToast('Admin Session: Task Not Saved to Database');
      setForm({ company: '', role: '', status: 'SAVED', location: 'Bengaluru' });
      return;
    }
    const res = await fetch(`${API_BASE}/jobs`, {
      method: 'POST', headers: { ...authHeaders(), 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify(form)
    });
    if (res.ok) { setForm({ company: '', role: '', status: 'SAVED', location: 'Bengaluru' }); loadJobs(false); showToast('Job Added to Tracker'); }
  };

  const handleJobAction = async (jobItem, targetStatus, openJobUrl = false) => {
    if (user?.role === 'ADMIN') {
      showToast('Admin Session: Action Not Saved to Database');
      if (openJobUrl && jobItem.applyUrl) window.open(jobItem.applyUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const res = await fetch(`${API_BASE}/jobs`, {
      method: 'POST', headers: { ...authHeaders(), 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({ company: jobItem.company, role: jobItem.role, location: jobItem.location, status: targetStatus })
    });
    if (res.ok) {
      loadJobs(false);
      showToast(targetStatus === 'APPLIED' ? `Marked ${jobItem.company} as Applied` : `Saved ${jobItem.company} to Trying to Apply`);
    }
    if (openJobUrl && jobItem.applyUrl) {
      window.open(jobItem.applyUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const moveStage = async (id, nextStatus) => {
    if (user?.role === 'ADMIN') return;
    await fetch(`${API_BASE}/jobs/${id}/status`, { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ status: nextStatus }) });
    loadJobs(false);
  };

  const deleteJob = async (id) => {
    if (user?.role === 'ADMIN') return;
    await fetch(`${API_BASE}/jobs/${id}`, { method: 'DELETE', headers: authHeaders() });
    loadJobs(false);
  };

  const sendAiQuery = async (promptText, nameToUse = verifiedName, mobileToUse = verifiedMobile) => {
    if (!user?.token) {
      setMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: `Thank You, ${nameToUse}! Please Sign in to Ask Questions About Live Job Openings, Locations, and Roles.`,
          showSignInBtn: true
        }
      ]);
      return;
    }
    setLoadingAi(true);
    try {
      const res = await fetch(`${API_BASE}/ai/chat`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ message: promptText, leadName: nameToUse, leadMobile: mobileToUse })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { sender: 'ai', text: data.reply, showExploreBtn: true }]);
      if (user?.role === 'ADMIN') loadAdminDatabase(false);
    } catch {
      setMessages(prev => [...prev, { sender: 'ai', text: 'Unable to Reach AI Service.', showExploreBtn: true }]);
    } finally {
      setLoadingAi(false);
    }
  };

  const askAiFromCard = (promptText) => {
    setChatOpen(true);
    if (chatStep !== 'READY') {
      setMessages(prev => [
        ...prev,
        { sender: 'ai', text: chatStep === 'ASK_NAME' ? 'Please enter your full name first:' : 'Please enter your 10-digit mobile number:', showExploreBtn: false }
      ]);
      return;
    }
    setMessages(prev => [...prev, { sender: 'user', text: promptText }]);
    sendAiQuery(promptText);
  };

  const handleChatInputChange = (val) => {
    if (chatStep === 'ASK_NAME') {
      setInput(val.replace(/[^A-Za-z\s]/g, ''));
    } else if (chatStep === 'ASK_MOBILE') {
      setInput(val.replace(/\D/g, '').slice(0, 10));
    } else {
      setInput(val);
    }
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;
    setInput('');

    setMessages(prev => [...prev, { sender: 'user', text: raw }]);

    if (chatStep === 'ASK_NAME') {
      if (raw.length < 2 || !/^[A-Za-z\s]+$/.test(raw)) {
        setMessages(prev => [...prev, { sender: 'ai', text: 'Enter Valid Name:', showExploreBtn: false }]);
        return;
      }
      setVerifiedName(raw);
      setChatStep('ASK_MOBILE');
      setMessages(prev => [...prev, { sender: 'ai', text: `Nice to Meet You, ${raw}! Please Enter Your 10-Digit Mobile Number:`, showExploreBtn: false }]);
      return;
    }

    if (chatStep === 'ASK_MOBILE') {
      if (!/^\d{10}$/.test(raw)) {
        setMessages(prev => [...prev, { sender: 'ai', text: 'Enter Valid Mobile Number:', showExploreBtn: false }]);
        return;
      }
      setVerifiedMobile(raw);
      setChatStep('READY');
      setMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: 'Thank you! Ask any question about job openings, job roles, or hiring companies.',
          showExploreBtn: true
        }
      ]);
      return;
    }

    sendAiQuery(raw);
  };

  const savedCount = jobs.filter(j => j.status === 'SAVED').length;
  const appliedCount = jobs.filter(j => j.status === 'APPLIED').length;
  const interviewCount = jobs.filter(j => j.status === 'INTERVIEW').length;
  const offerCount = jobs.filter(j => j.status === 'OFFER').length;

  const filteredJobs = jobs.filter(j => {
    const matchesText = j.company.toLowerCase().includes(search.toLowerCase()) ||
      j.role.toLowerCase().includes(search.toLowerCase()) ||
      j.location.toLowerCase().includes(search.toLowerCase());
    const matchesStage = stageFilter === 'ALL' || j.status === stageFilter;
    return matchesText && matchesStage;
  });

  const visibleStages = stageFilter === 'ALL' ? STAGES : STAGES.filter(s => s.key === stageFilter);

  const totalPages = Math.max(1, Math.ceil(hiringCompanies.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedCompanies = hiringCompanies.slice(startIndex, startIndex + itemsPerPage);

  const goToPage = (pageNum) => {
    const clamped = Math.max(1, Math.min(pageNum, totalPages));
    setCurrentPage(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {!user && !showAuthScreen ? (
        <LandingPage
          countries={COUNTRIES}
          selectedCountryCode={selectedCountryCode}
          setSelectedCountryCode={setSelectedCountryCode}
          selectedCity={selectedCity}
          setSelectedCity={setSelectedCity}
          companyFilter={companyFilter}
          setCompanyFilter={setCompanyFilter}
          roleFilter={roleFilter}
          setRoleFilter={setRoleFilter}
          domainFilter={domainFilter}
          setDomainFilter={setDomainFilter}
          onRequireAuth={openAuthGate}
          onLogoHome={handleLogoNavigateHome}
          BrandLogo={BrandLogo}
        />
      ) : !user && showAuthScreen ? (
        <div className="auth-wrapper">
          <div style={{ flex: 1, display: 'grid', placeItems: 'center', width: '100%', padding: '24px 0' }}>
            <div className="auth-card">
              <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '8px' }}>
                <button type="button" className="link-btn" onClick={handleLogoNavigateHome}>
                  ← Back to Home
                </button>
              </div>
              <div className="auth-header">
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px', cursor: 'pointer' }} onClick={handleLogoNavigateHome}>
                  <BrandLogo size={48} />
                </div>
                <h2>
                  {authMode === 'login' && 'Candidate Sign In'}
                  {authMode === 'signup' && 'Create Account'}
                  {authMode === 'admin' && 'Admin Login'}
                  {authMode === 'reset' && 'Reset Password'}
                </h2>
                <p>Sign in or Create an Account to Explore Openings and Track Applications</p>
              </div>

              {authMode !== 'reset' && (
                <div className="auth-tabs">
                  <button type="button" className={`auth-tab ${authMode === 'login' ? 'active' : ''}`} onClick={() => switchAuthMode('login')}>Sign In</button>
                  <button type="button" className={`auth-tab ${authMode === 'signup' ? 'active' : ''}`} onClick={() => switchAuthMode('signup')}>Sign Up</button>
                  <button type="button" className={`auth-tab ${authMode === 'admin' ? 'active' : ''}`} onClick={() => switchAuthMode('admin')}>Admin Login</button>
                </div>
              )}

              {authSuccess && <div className="alert-success">{authSuccess}</div>}

              <form onSubmit={handleAuthSubmit} className="auth-form" autoComplete="off" noValidate>
                {authMode === 'signup' && (
                  <>
                    <div className="field">
                      <label>Full Name</label>
                      <input className={fieldErrors.fullName ? 'input-error' : ''} placeholder="Enter Your Full Name" autoComplete="off" value={authForm.fullName}
                        onBlur={() => validateSingleField('fullName')}
                        onChange={e => { const u = { ...authForm, fullName: e.target.value }; setAuthForm(u); if (fieldErrors.fullName) validateSingleField('fullName', u); }} />
                      {fieldErrors.fullName && <span className="field-error-text">{fieldErrors.fullName}</span>}
                    </div>
                    <div className="field">
                      <label>Mobile Number</label>
                      <input type="tel" inputMode="numeric" maxLength={10} className={fieldErrors.mobileNumber ? 'input-error' : ''} placeholder="Enter Your Mobile Number" autoComplete="off" value={authForm.mobileNumber}
                        onBlur={() => validateSingleField('mobileNumber')}
                        onChange={e => { const digits = e.target.value.replace(/\D/g, '').slice(0, 10); const u = { ...authForm, mobileNumber: digits }; setAuthForm(u); if (fieldErrors.mobileNumber) validateSingleField('mobileNumber', u); }} />
                      {fieldErrors.mobileNumber && <span className="field-error-text">{fieldErrors.mobileNumber}</span>}
                    </div>
                  </>
                )}

                <div className="field">
                  <label>Email Address</label>
                  <input type="email" className={fieldErrors.email ? 'input-error' : ''} placeholder="Enter Your Email Address" autoComplete="off" value={authForm.email}
                    onBlur={() => validateSingleField('email')}
                    onChange={e => { const u = { ...authForm, email: e.target.value }; setAuthForm(u); if (fieldErrors.email) validateSingleField('email', u); }} />
                  {fieldErrors.email && <span className="field-error-text">{fieldErrors.email}</span>}
                </div>

                {authMode !== 'reset' ? (
                  <>
                    <div className="field">
                      <label>Password</label>
                      <input type="password" className={fieldErrors.password ? 'input-error' : ''} placeholder="Enter Your Password" autoComplete="new-password" value={authForm.password}
                        onBlur={() => validateSingleField('password')}
                        onChange={e => { const u = { ...authForm, password: e.target.value }; setAuthForm(u); if (fieldErrors.password) validateSingleField('password', u); }} />
                      {fieldErrors.password && <span className="field-error-text">{fieldErrors.password}</span>}
                    </div>

                    {authMode === 'signup' && (
                      <div className="field">
                        <label>Re-Enter Password</label>
                        <input type="password" className={fieldErrors.confirmPassword ? 'input-error' : ''} placeholder="Re-Enter Your Password" autoComplete="new-password" value={authForm.confirmPassword}
                          onBlur={() => validateSingleField('confirmPassword')}
                          onChange={e => { const u = { ...authForm, confirmPassword: e.target.value }; setAuthForm(u); if (fieldErrors.confirmPassword) validateSingleField('confirmPassword', u); }} />
                        {fieldErrors.confirmPassword && <span className="field-error-text">{fieldErrors.confirmPassword}</span>}
                      </div>
                    )}

                    <div className="field">
                      <label>Security Verification (Captcha)</label>
                      <div className="captcha-row">
                        <div className="captcha-challenge">{captchaCode}</div>
                        <button type="button" className="captcha-refresh" onClick={refreshCaptcha} title="Refresh Captcha">↻</button>
                        <input className={fieldErrors.captchaInput ? 'input-error' : ''} placeholder="Enter Captcha Code" autoComplete="off" value={authForm.captchaInput}
                          onBlur={() => validateSingleField('captchaInput')}
                          onChange={e => { const u = { ...authForm, captchaInput: e.target.value }; setAuthForm(u); if (fieldErrors.captchaInput) validateSingleField('captchaInput', u); }} />
                      </div>
                      {fieldErrors.captchaInput && <span className="field-error-text">{fieldErrors.captchaInput}</span>}
                    </div>
                  </>
                ) : (
                  <div className="field">
                    <label>New Password</label>
                    <input type="password" className={fieldErrors.newPassword ? 'input-error' : ''} placeholder="Enter New Password" autoComplete="new-password" value={authForm.newPassword}
                      onBlur={() => validateSingleField('newPassword')}
                      onChange={e => { const u = { ...authForm, newPassword: e.target.value }; setAuthForm(u); if (fieldErrors.newPassword) validateSingleField('newPassword', u); }} />
                    {fieldErrors.newPassword && <span className="field-error-text">{fieldErrors.newPassword}</span>}
                  </div>
                )}

                <button type="submit" className={`btn ${authMode === 'admin' ? 'btn-admin' : 'btn-primary'}`} style={{ justifyContent: 'center', padding: '11px' }} disabled={authLoading}>
                  {authLoading ? 'Please Wait...' : authMode === 'login' ? 'Sign In' : authMode === 'signup' ? 'Create Account' : authMode === 'admin' ? 'Admin Login' : 'Update Password'}
                </button>
              </form>

              <div className="auth-links">
                {authMode !== 'reset' ? (
                  <>
                    <button type="button" className="link-btn" onClick={() => switchAuthMode('reset')}>Forgot Password?</button>
                    <button type="button" className="link-btn" onClick={() => switchAuthMode(authMode === 'signup' ? 'login' : 'signup')}>
                      {authMode === 'signup' ? 'Already Have an Account? Sign In' : 'Create New Account'}
                    </button>
                  </>
                ) : (
                  <button type="button" className="link-btn" onClick={() => switchAuthMode('login')}>← Back to Sign In</button>
                )}
              </div>
            </div>
          </div>

          <footer className="site-footer" style={{ width: '100%' }}>
            <div className="footer-inner">
              <div>© 2026 CloudTrack AI. All Rights Reserved.</div>
              <div className="footer-links">
                <span>Privacy Policy</span>
                <span>Terms of Service</span>
                <span>Security</span>
              </div>
            </div>
          </footer>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {toastMsg && (
            <div className="toast-top-center">
              <span>✓</span>
              <span>{toastMsg}</span>
            </div>
          )}

          <nav className="navbar">
            <button type="button" className="brand-clickable" onClick={handleLogoNavigateHome} title="Return to Top of Home Page">
              <BrandLogo size={38} />
              <div>
                <h1>CloudTrack AI</h1>
                <span>Enterprise Career Management</span>
              </div>
            </button>

            <div className="view-switcher">
              <button
                className={`tab-pill ${activeTab === 'discover' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('discover');
                  searchLiveJobs(companyFilter, roleFilter, domainFilter, selectedCountryCode === 'ALL' ? '' : currentCountry.name, selectedCity === 'All Cities' ? '' : selectedCity);
                }}
              >
                🔍 Live Job Openings
              </button>
              <button className={`tab-pill ${activeTab === 'pipeline' ? 'active' : ''}`} onClick={() => setActiveTab('pipeline')}>
                My Job Tracker ({jobs.length})
              </button>
              {user.role === 'ADMIN' && (
                <button
                  className={`tab-pill ${activeTab === 'admin' ? 'active' : ''}`}
                  style={activeTab === 'admin' ? { background: '#f59e0b', color: '#090d16', borderColor: '#f59e0b' } : {}}
                  onClick={() => { setActiveTab('admin'); loadAdminDatabase(false); }}
                >
                  🛡️ Admin
                </button>
              )}
            </div>

            <div className="nav-actions">
              <button
                onClick={() => {
                  setAccountOpen(true);
                  setShowChangePasswordBox(false);
                  setProfileSavedMsg('');
                  setProfileErrors({});
                }}
                className="btn btn-ghost"
              >
                👤 Account ({user.fullName})
              </button>
              <button onClick={logout} className="btn btn-ghost">
                Logout
              </button>
            </div>
          </nav>

          {selectedJobDetail && (
            <div className="modal-backdrop" onClick={() => setSelectedJobDetail(null)}>
              <div className="job-detail-modal" onClick={e => e.stopPropagation()}>
                <div className="detail-header-grid">
                  <div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#818cf8', textTransform: 'uppercase' }}>
                        {selectedJobDetail.company}
                      </span>
                      <span className={`stack-tag ${selectedJobDetail.companyType?.includes('MNC') ? 'badge-mnc' : 'badge-startup'}`}>
                        {selectedJobDetail.companyType || 'Enterprise MNC'}
                      </span>
                      <span className="stack-tag badge-domain">{selectedJobDetail.domain || 'IT Role'}</span>
                    </div>
                    <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#ffffff' }}>
                      {selectedJobDetail.role}
                    </h2>
                  </div>
                  <button onClick={() => setSelectedJobDetail(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '22px' }}>✕</button>
                </div>

                <div className="detail-meta-row">
                  <div className="detail-meta-box">
                    <div className="detail-meta-label">Location</div>
                    <div className="detail-meta-val">📍 {selectedJobDetail.location}</div>
                  </div>
                  <div className="detail-meta-box">
                    <div className="detail-meta-label">Posted Time</div>
                    <div className="detail-meta-val">🕒 {selectedJobDetail.postedAgo}</div>
                  </div>
                  <div className="detail-meta-box">
                    <div className="detail-meta-label">Employment Type</div>
                    <div className="detail-meta-val">{selectedJobDetail.jobType || 'Full-Time'}</div>
                  </div>
                </div>

                <div className="job-desc-body">
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#ffffff', marginBottom: '10px' }}>
                    Role Position Description
                  </div>
                  {selectedJobDetail.description}
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ flex: 1, justifyContent: 'center', padding: '11px' }}
                    onClick={() => { handleJobAction(selectedJobDetail, 'SAVED', false); setSelectedJobDetail(null); }}
                  >
                    + Save to Trying to Apply
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1, justifyContent: 'center', padding: '11px' }}
                    onClick={() => {
                      handleJobAction(selectedJobDetail, 'SAVED', true);
                      setSelectedJobDetail(null);
                    }}
                  >
                    ✓ Apply Now ↗
                  </button>
                </div>
              </div>
            </div>
          )}

          {accountOpen && (
            <div className="modal-backdrop" onClick={() => { setAccountOpen(false); setShowChangePasswordBox(false); }}>
              <div className="modal-card" onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Account Settings</h2>
                  <button onClick={() => { setAccountOpen(false); setShowChangePasswordBox(false); }} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '18px' }}>✕</button>
                </div>
                {profileSavedMsg && <div className="alert-success">{profileSavedMsg}</div>}
                <form onSubmit={handleProfileSave} className="auth-form">
                  <div className="field"><label>Email Address (Account ID)</label><input value={user.email} disabled style={{ opacity: 0.6 }} /></div>
                  <div className="field">
                    <label>Full Name</label>
                    <input className={profileErrors.fullName ? 'input-error' : ''} placeholder="Enter Your Full Name" value={profileForm.fullName} onChange={e => setProfileForm({ ...profileForm, fullName: e.target.value })} />
                    {profileErrors.fullName && <span className="field-error-text">{profileErrors.fullName}</span>}
                  </div>
                  <div className="field">
                    <label>Target Job Position</label>
                    <input placeholder="Enter Target Job Position" value={profileForm.targetRole} onChange={e => setProfileForm({ ...profileForm, targetRole: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Preferred Country</label>
                    <select
                      value={accountCountry}
                      onChange={e => {
                        const chosenCountry = e.target.value;
                        setAccountCountry(chosenCountry);
                        const cObj = COUNTRIES.find(c => c.name === chosenCountry);
                        const firstCity = cObj ? cObj.cities.filter(ct => ct !== 'All Cities')[0] : 'Bengaluru';
                        setProfileForm({ ...profileForm, preferredLocation: firstCity });
                      }}
                    >
                      {COUNTRIES.filter(c => c.code !== 'ALL').map(c => (
                        <option key={c.code} value={c.name}>{c.flag} {c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Preferred City</label>
                    <select
                      value={profileForm.preferredLocation}
                      onChange={e => setProfileForm({ ...profileForm, preferredLocation: e.target.value })}
                    >
                      {(COUNTRIES.find(c => c.name === accountCountry)?.cities || ['Bengaluru'])
                        .filter(ct => ct !== 'All Cities')
                        .map(city => (
                          <option key={city} value={city}>{city}</option>
                        ))}
                    </select>
                  </div>

                  {!showChangePasswordBox ? (
                    <div>
                      <button
                        type="button"
                        className="link-btn"
                        style={{ fontSize: '13px', fontWeight: 600 }}
                        onClick={() => setShowChangePasswordBox(true)}
                      >
                        🔑 Change Password
                      </button>
                    </div>
                  ) : (
                    <div className="field" style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <label style={{ marginBottom: 0 }}>New Password</label>
                        <button
                          type="button"
                          style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '11px' }}
                          onClick={() => { setShowChangePasswordBox(false); setProfileForm({ ...profileForm, newPassword: '' }); }}
                        >
                          Cancel
                        </button>
                      </div>
                      <input
                        type="password"
                        className={profileErrors.newPassword ? 'input-error' : ''}
                        placeholder="Enter New Password"
                        value={profileForm.newPassword}
                        onChange={e => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                      />
                      {profileErrors.newPassword && <span className="field-error-text">{profileErrors.newPassword}</span>}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Save Changes</button>
                    <button type="button" className="btn btn-ghost" onClick={() => { setAccountOpen(false); setShowChangePasswordBox(false); }}>Close</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {supportOpen && (
            <div className="modal-backdrop" onClick={() => setSupportOpen(false)}>
              <div className="modal-card" onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Help & Support Center</h2>
                  <button onClick={() => setSupportOpen(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '18px' }}>✕</button>
                </div>
                {supportSent ? (
                  <div className="alert-success">Support Request Submitted. Our Team Will Respond to {user.email} Shortly.</div>
                ) : (
                  <form onSubmit={e => { e.preventDefault(); setSupportSent(true); showToast('Support Ticket Submitted'); }} className="auth-form">
                    <div className="field">
                      <label>Subject</label>
                      <input required placeholder="Enter Issue or Inquiry Subject" value={supportForm.subject} onChange={e => setSupportForm({ ...supportForm, subject: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Message</label>
                      <input required placeholder="Describe How We Can Assist You" value={supportForm.message} onChange={e => setSupportForm({ ...supportForm, message: e.target.value })} />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }}>Send to Support</button>
                  </form>
                )}
              </div>
            </div>
          )}

          <main className="container" style={{ paddingBottom: '32px' }}>
            {activeTab !== 'admin' && (
              <CareerHero
                userName={user.fullName}
                onDiscoverClick={() => {
                  setActiveTab('discover');
                  searchLiveJobs(companyFilter, roleFilter, domainFilter, selectedCountryCode === 'ALL' ? '' : currentCountry.name, selectedCity === 'All Cities' ? '' : selectedCity);
                }}
                onTrackerClick={() => setActiveTab('pipeline')}
                onAiClick={() => setChatOpen(true)}
              />
            )}

            {activeTab === 'admin' && user.role === 'ADMIN' ? (
              <section className="admin-panel">
                <div className="admin-toolbar">
                  <div>
                    <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#fbbf24' }}>🛡️ Admin Console</h2>
                    <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>Candidate Accounts and AI Assistant Inquiry Records.</p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="button" className="btn btn-ghost" onClick={() => { setAccountOpen(true); setShowChangePasswordBox(true); setProfileSavedMsg(''); setProfileErrors({}); }}>🔑 Change Password</button>
                    <button type="button" className="btn btn-success" onClick={() => loadAdminDatabase(true)}>↻ Refresh</button>
                    <button type="button" className="btn btn-ghost" style={{ borderColor: '#ef4444', color: '#fca5a5' }} onClick={logout}>Logout</button>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card"><div><div className="stat-label">Registered Users</div><div className="stat-value" style={{ color: '#38bdf8' }}>{adminData.totalUsers}</div></div><span className="stat-pill">Active Accounts</span></div>
                  <div className="stat-card"><div><div className="stat-label">AI Chatbot Inquiries</div><div className="stat-value" style={{ color: '#a855f7' }}>{adminData.totalAiQueries}</div></div><span className="stat-pill">Logged Queries</span></div>
                  <div className="stat-card"><div><div className="stat-label">Total Jobs Tracked</div><div className="stat-value" style={{ color: '#10b981' }}>{adminData.totalJobs}</div></div><span className="stat-pill">Tracked Jobs</span></div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                  <button className={`tab-pill ${adminSubTab === 'users' ? 'active' : ''}`} onClick={() => setAdminSubTab('users')}>👥 Registered Users ({adminData.users.length})</button>
                  <button className={`tab-pill ${adminSubTab === 'ai_logs' ? 'active' : ''}`} onClick={() => setAdminSubTab('ai_logs')}>🤖 AI Chatbot Inquiries ({adminData.aiLogs.length})</button>
                </div>

                {adminSubTab === 'users' ? (
                  <div className="db-table-wrap">
                    <table className="db-table">
                      <thead><tr><th>ID</th><th>Full Name</th><th>Mobile Number</th><th>Email Address</th><th>Role</th><th>Target Position</th><th>Preferred City</th><th>Tracked Jobs</th></tr></thead>
                      <tbody>
                        {adminData.users.map(u => (
                          <tr key={u.id}>
                            <td>#{u.id}</td><td style={{ fontWeight: 600 }}>{u.fullName}</td><td>{u.mobileNumber || '—'}</td><td>{u.email}</td>
                            <td><span className="stat-pill" style={u.role === 'ADMIN' ? { background: 'rgba(245,158,11,0.2)', color: '#fbbf24' } : {}}>{u.role}</span></td>
                            <td>{u.targetRole}</td><td>{u.preferredLocation?.split('/')[0]?.split(',')[0]?.trim()}</td><td><strong>{u.jobCount}</strong></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="db-table-wrap">
                    <table className="db-table">
                      <thead><tr><th>Log ID</th><th>User & Mobile</th><th>Email Address</th><th>Question Asked to AI</th><th>AI Response</th><th>Time</th></tr></thead>
                      <tbody>
                        {adminData.aiLogs.length === 0 ? (
                          <tr><td colSpan="6" style={{ textAlign: 'center', color: '#94a3b8' }}>No Candidate AI Chatbot Inquiries Recorded Yet.</td></tr>
                        ) : adminData.aiLogs.map(log => (
                          <tr key={log.id}>
                            <td>#{log.id}</td><td style={{ fontWeight: 600 }}>{log.userName}</td><td>{log.userEmail}</td>
                            <td style={{ color: '#a5b4fc', fontWeight: 500 }}>{log.question}</td>
                            <td style={{ maxWidth: '380px', color: '#cbd5e1' }}>{log.aiResponse}</td>
                            <td style={{ fontSize: '12px', color: '#94a3b8' }}>{log.createdAt?.replace('T', ' ').slice(0, 16)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ) : activeTab === 'discover' ? (
              <section>
                <div className="toolbar">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <div>
                      <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
                        Live Job Openings ({hiringCompanies.length} Total • Showing {hiringCompanies.length === 0 ? 0 : startIndex + 1}–{Math.min(startIndex + itemsPerPage, hiringCompanies.length)})
                      </h2>
                      <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>
                        Search by Company, Job Role, IT or Non IT Category, Country, and City across MNCs and Startups.
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <select
                        aria-label="Listings Per Page"
                        style={{ width: 'auto', padding: '8px 12px' }}
                        value={itemsPerPage}
                        onChange={e => {
                          setItemsPerPage(Number(e.target.value));
                          setCurrentPage(1);
                        }}
                      >
                        <option value={12}>12 Listings / Page</option>
                        <option value={24}>24 Listings / Page</option>
                        <option value={36}>36 Listings / Page</option>
                        <option value={48}>48 Listings / Page</option>
                      </select>

                      <button type="button" className="btn btn-nearby" onClick={handleNearbyJobOpenings}>
                        📍 Nearby Job Openings
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setCompanyFilter('');
                          setRoleFilter('');
                          setDomainFilter('ALL');
                          setSelectedCountryCode('ALL');
                          setSelectedCity('All Cities');
                          searchLiveJobs('', '', 'ALL', '', '');
                          showToast('List Is Refreshed');
                        }}
                      >
                        ↻ Show All Openings
                      </button>
                    </div>
                  </div>

                  {/* COMPANY + ROLE + CATEGORY + COUNTRY + CITY + SEARCH JOBS */}
                  <form onSubmit={handleLiveSearchSubmit} className="filter-bar-5col">
                    <AutocompleteInput
                      placeholder="Search Company..."
                      value={companyFilter}
                      onChange={setCompanyFilter}
                      suggestions={COMPANY_SUGGESTIONS}
                    />

                    <AutocompleteInput
                      placeholder="Job Role or Skill..."
                      value={roleFilter}
                      onChange={setRoleFilter}
                      suggestions={ROLE_SUGGESTIONS}
                    />

                    <select
                      aria-label="Select Job Category"
                      value={domainFilter}
                      onChange={e => setDomainFilter(e.target.value)}
                    >
                      <option value="ALL">Categories (IT & Non IT)</option>
                      <option value="IT">IT Jobs</option>
                      <option value="NON_IT">Non IT Jobs</option>
                    </select>

                    <select
                      aria-label="Select Country"
                      value={selectedCountryCode}
                      onChange={e => {
                        setSelectedCountryCode(e.target.value);
                        setSelectedCity('All Cities');
                      }}
                    >
                      {COUNTRIES.map(c => (
                        <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                      ))}
                    </select>

                    <select
                      aria-label="Select City"
                      value={selectedCity}
                      onChange={e => setSelectedCity(e.target.value)}
                    >
                      {currentCountry.cities.map(city => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>

                    <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }}>
                      {loadingCompanies ? 'Searching...' : 'Search Jobs'}
                    </button>
                  </form>
                </div>

                {loadingCompanies ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>Loading Live Job Openings...</div>
                ) : paginatedCompanies.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                    No Openings Matched That Exact Filter. Click <strong>Show All Openings</strong> to View All Active Openings.
                  </div>
                ) : (
                  <>
                    <div className="companies-grid">
                      {paginatedCompanies.map((jobItem, index) => (
                        <div key={startIndex + index} className="company-card">
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '8px' }}>
                              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#fff' }}>{jobItem.company}</h3>
                              <span className="stat-pill">📍 {jobItem.location}</span>
                            </div>
                            <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                              <span className={`stack-tag ${jobItem.companyType?.includes('MNC') ? 'badge-mnc' : 'badge-startup'}`}>
                                {jobItem.companyType || 'Enterprise MNC'}
                              </span>
                              <span className="stack-tag badge-domain">{jobItem.domain || 'IT Role'}</span>
                            </div>
                            <div
                              style={{ fontSize: '14px', color: '#a5b4fc', fontWeight: 600, marginTop: '8px' }}
                              onClick={() => setSelectedJobDetail(jobItem)}
                            >
                              {jobItem.role}
                            </div>
                            <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '8px', lineHeight: 1.55 }}>
                              {jobItem.description?.replace(/\n+/g, ' ').slice(0, 120)}...
                            </p>
                            <div style={{ marginTop: '10px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <span className="stack-tag" style={{ color: '#38bdf8', borderColor: 'rgba(56,189,248,0.4)' }}>
                                🕒 {jobItem.postedAgo} ({jobItem.exactDate})
                              </span>
                              <span className="stack-tag">{jobItem.jobType || jobItem.category}</span>
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ justifyContent: 'center', fontSize: '12px' }}
                              onClick={() => setSelectedJobDetail(jobItem)}
                            >
                              📄 View Details
                            </button>
                            <button
                              type="button"
                              className="btn btn-success"
                              style={{ justifyContent: 'center', fontSize: '12px' }}
                              onClick={() => handleJobAction(jobItem, 'APPLIED', true)}
                            >
                              ✓ Apply
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pagination-bar">
                      <div style={{ fontSize: '13px', color: '#94a3b8' }}>
                        Page <strong style={{ color: '#fff' }}>{safePage}</strong> of <strong style={{ color: '#fff' }}>{totalPages}</strong> ({hiringCompanies.length} Total Openings)
                      </div>

                      <div className="page-btn-group">
                        <button
                          type="button"
                          className="page-num-btn"
                          disabled={safePage <= 1}
                          onClick={() => goToPage(safePage - 1)}
                        >
                          ← Previous
                        </button>

                        {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                          .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 2)
                          .map((p, idx, arr) => (
                            <React.Fragment key={p}>
                              {idx > 0 && arr[idx - 1] !== p - 1 && (
                                <span style={{ color: '#64748b', padding: '0 4px' }}>…</span>
                              )}
                              <button
                                type="button"
                                className={`page-num-btn ${safePage === p ? 'active' : ''}`}
                                onClick={() => goToPage(p)}
                              >
                                {p}
                              </button>
                            </React.Fragment>
                          ))}

                        <button
                          type="button"
                          className="page-num-btn"
                          disabled={safePage >= totalPages}
                          onClick={() => goToPage(safePage + 1)}
                        >
                          Next →
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            ) : (
              <>
                <section className="stats-grid">
                  <div className="stat-card" onClick={() => setStageFilter('SAVED')}><div><div className="stat-label">Trying to Apply (Saved)</div><div className="stat-value" style={{ color: '#cbd5e1' }}>{savedCount}</div></div><span className="stat-pill">Wishlist</span></div>
                  <div className="stat-card" onClick={() => setStageFilter('APPLIED')}><div><div className="stat-label">Applied</div><div className="stat-value" style={{ color: '#38bdf8' }}>{appliedCount}</div></div><span className="stat-pill">Submitted</span></div>
                  <div className="stat-card" onClick={() => setStageFilter('INTERVIEW')}><div><div className="stat-label">Interviewing</div><div className="stat-value" style={{ color: '#f59e0b' }}>{interviewCount}</div></div><span className="stat-pill">Active</span></div>
                  <div className="stat-card" onClick={() => setStageFilter('OFFER')}><div><div className="stat-label">Offers Received</div><div className="stat-value" style={{ color: '#10b981' }}>{offerCount}</div></div><span className="stat-pill">Success</span></div>
                </section>

                <section className="toolbar">
                  <form onSubmit={addJob} className="form-row">
                    <AutocompleteInput placeholder="Enter Company Name" value={form.company} onChange={val => setForm({ ...form, company: val })} suggestions={COMPANY_SUGGESTIONS} required />
                    <AutocompleteInput placeholder="Enter Job Role" value={form.role} onChange={val => setForm({ ...form, role: val })} suggestions={ROLE_SUGGESTIONS} required />
                    <select value={form.location} onChange={e => setForm({ ...form, location: e.target.value })}>
                      {SINGLE_CITY_OPTIONS.map(city => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>
                    <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                      {STAGES.map(s => <option key={s.key} value={s.key}>{s.short}</option>)}
                    </select>
                    <button type="submit" className="btn btn-success">+ Add Job</button>
                  </form>

                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '220px' }}>
                      <AutocompleteInput placeholder="Search Tracked Jobs by Company, Role, or City" value={search} onChange={setSearch} suggestions={[...COMPANY_SUGGESTIONS, ...ROLE_SUGGESTIONS]} />
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button type="button" className={`tab-pill ${stageFilter === 'ALL' ? 'active' : ''}`} onClick={() => setStageFilter('ALL')}>All ({jobs.length})</button>
                      <button type="button" className={`tab-pill ${stageFilter === 'SAVED' ? 'active' : ''}`} onClick={() => setStageFilter('SAVED')}>Trying to Apply ({savedCount})</button>
                      <button type="button" className={`tab-pill ${stageFilter === 'APPLIED' ? 'active' : ''}`} onClick={() => setStageFilter('APPLIED')}>Applied ({appliedCount})</button>
                      <button type="button" className={`tab-pill ${stageFilter === 'INTERVIEW' ? 'active' : ''}`} onClick={() => setStageFilter('INTERVIEW')}>Interview ({interviewCount})</button>
                      <button type="button" className="btn btn-ghost" onClick={() => loadJobs(true)}>↻ Refresh</button>
                    </div>
                  </div>
                </section>

                <section className="kanban" style={{ gridTemplateColumns: `repeat(${visibleStages.length}, 1fr)` }}>
                  {visibleStages.map(stage => {
                    const stageJobs = filteredJobs.filter(j => j.status === stage.key);
                    return (
                      <div key={stage.key} className="column">
                        <div className="col-header">
                          <div className="col-title"><span className="dot" style={{ background: stage.color }}></span>{stage.label}</div>
                          <span className="count-badge">{stageJobs.length}</span>
                        </div>
                        {stageJobs.map(job => (
                          <div key={job.id} className="job-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span className={`status-chip chip-${job.status}`}>{stage.short}</span>
                              <button type="button" onClick={() => deleteJob(job.id)} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '12px' }}>✕</button>
                            </div>
                            <div className="job-role">{job.role}</div>
                            <div className="job-company">{job.company}</div>
                            <div className="job-meta"><span>📍 {job.location}</span><span>#{job.id}</span></div>
                            <div className="card-actions">
                              <select value={job.status} onChange={e => moveStage(job.id, e.target.value)}>
                                {STAGES.map(s => <option key={s.key} value={s.key}>Status: {s.short}</option>)}
                              </select>
                              <button type="button" className="btn-ai-mini" onClick={() => askAiFromCard(`Show job details and required skills for ${job.role} at ${job.company}`)}>✨ Job Info</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </section>
              </>
            )}
          </main>

          <footer className="site-footer">
            <div className="footer-inner">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <BrandLogo size={24} />
                <span>© 2026 CloudTrack AI. All Rights Reserved.</span>
              </div>
              <div className="footer-links">
                <button type="button" className="footer-link" onClick={() => { setSupportOpen(true); setSupportSent(false); setSupportForm({ subject: '', message: '' }); }}>
                  Help & Support
                </button>
                <span className="footer-link" onClick={() => showToast('Privacy Policy: Your Personal Data Is Encrypted and Never Shared.')}>Privacy Policy</span>
                <span className="footer-link" onClick={() => showToast('Terms of Service: Standard Enterprise Candidate Usage Terms Apply.')}>Terms of Service</span>
                <span style={{ color: '#10b981', fontWeight: 600 }}>● All Systems Operational</span>
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* AI JOB ASSISTANT WITH DIRECT JOB-ONLY ANSWERS & EXPLORE JOBS BUTTON */}
      <div ref={chatContainerRef}>
        {!chatOpen ? (
          <button type="button" className="chat-launcher" onClick={() => setChatOpen(true)}>
            <span>✨</span>
            <span>Ask AI Assistant</span>
          </button>
        ) : (
          <aside className="chat-widget">
            <div className="chat-header">
              <span>✨ AI Job Assistant</span>
              <button onClick={() => setChatOpen(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '16px' }}>✕</button>
            </div>

            <div className="chat-body" ref={chatBodyRef}>
              {messages.map((m, idx) => (
                <div key={idx} className={`msg ${m.sender === 'user' ? 'msg-user' : 'msg-ai'}`}>
                  <div>{toEnglishTitleCase(m.text)}</div>
                  {m.sender === 'ai' && m.showSignInBtn && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ marginTop: '10px', padding: '7px 14px', fontSize: '12px' }}
                      onClick={() => {
                        setChatOpen(false);
                        openAuthGate('login', 'discover');
                      }}
                    >
                      Sign In →
                    </button>
                  )}

                </div>
              ))}
              {loadingAi && <div className="msg msg-ai">Fetching Job Details...</div>}
            </div>

            <form onSubmit={handleChatSubmit} className="chat-footer">
              <input
                type={chatStep === 'ASK_MOBILE' ? 'tel' : 'text'}
                inputMode={chatStep === 'ASK_MOBILE' ? 'numeric' : 'text'}
                placeholder={
                  chatStep === 'ASK_NAME' ? 'Enter Your Full Name...' :
                  chatStep === 'ASK_MOBILE' ? 'Enter Your Mobile Number...' :
                  'Ask About Job Openings, Locations, or Roles...'
                }
                maxLength={chatStep === 'ASK_MOBILE' ? 10 : undefined}
                value={input}
                onChange={e => handleChatInputChange(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Send</button>
            </form>
          </aside>
        )}
      </div>
    </>
  );
}
