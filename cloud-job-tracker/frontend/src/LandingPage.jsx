import React, { useState } from 'react';

export default function LandingPage({
  countries,
  selectedCountryCode,
  setSelectedCountryCode,
  selectedCity,
  setSelectedCity,
  companyFilter,
  setCompanyFilter,
  roleFilter,
  setRoleFilter,
  domainFilter,
  setDomainFilter,
  onRequireAuth,
  onLogoHome,
  BrandLogo
}) {
  const [supportNotice, setSupportNotice] = useState(false);
  const currentCountry = countries.find(c => c.code === selectedCountryCode) || countries[0];
  const svgNs = ['http://', 'www.w3.org', '/2000/svg'].join('');

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <nav className="navbar">
        <button type="button" className="brand-clickable" onClick={onLogoHome} title="Return to Top of Home Page">
          <BrandLogo size={40} />
          <div>
            <h1>CloudTrack AI</h1>
            <span>Global Career & Application Intelligence</span>
          </div>
        </button>

        <div className="view-switcher">
          <button type="button" className="tab-pill active" onClick={() => onRequireAuth('login', 'discover')}>
            🔍 Explore Live Jobs
          </button>
          <button type="button" className="tab-pill" onClick={() => onRequireAuth('login', 'pipeline')}>
            📊 My Job Tracker
          </button>
          <button type="button" className="tab-pill" onClick={() => onRequireAuth('admin', 'admin')}>
            🛡️ Admin
          </button>
        </div>

        <div className="nav-actions">
          <button type="button" className="btn btn-ghost" onClick={() => onRequireAuth('login', 'discover')}>
            Sign In
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onRequireAuth('signup', 'discover')}>
            Create Account
          </button>
        </div>
      </nav>

      <main className="container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', paddingTop: '24px', paddingBottom: '32px', gap: '24px' }}>
        <section style={{
          background: 'linear-gradient(135deg, rgba(79,70,229,0.25), rgba(6,182,212,0.14)), #111827',
          border: '1px solid rgba(99,102,241,0.38)',
          borderRadius: '24px',
          padding: '40px 44px',
          boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
          display: 'grid',
          gridTemplateColumns: '1.35fr 1fr',
          gap: '32px',
          alignItems: 'center'
        }}>
          <div>
            <div className="hero-badge">
              <span>✦</span>
              <span>Next-Generation Career Platform</span>
            </div>
            <h1 style={{ fontSize: '36px', fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.6px', color: '#ffffff' }}>
              Explore IT & Non IT Openings Across Global MNCs and Startups
            </h1>
            <p style={{ fontSize: '15px', color: '#cbd5e1', marginTop: '14px', lineHeight: 1.65 }}>
              Search Live Opportunities by Company, Role, Technology, Finance, Operations, Sales, and Management, and Track Every Application Stage Seamlessly.
            </p>
            <div className="hero-quote" style={{ marginTop: '18px' }}>
              “Your next career breakthrough begins with one focused search and consistent execution.”
            </div>
          </div>

          <div style={{ display: 'grid', gap: '14px' }}>
            <div
              className="landing-feature-card"
              onClick={() => onRequireAuth('login', 'discover')}
              style={{
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid #283548',
                borderRadius: '18px',
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px'
              }}
            >
              <svg width="52" height="52" viewBox="0 0 56 56" fill="none" xmlns={svgNs} style={{ flexShrink: 0 }}>
                <rect width="56" height="56" rx="14" fill="rgba(14,165,233,0.18)" />
                <circle cx="28" cy="28" r="14" stroke="#38BDF8" strokeWidth="2.5" />
                <ellipse cx="28" cy="28" rx="6.5" ry="14" stroke="#38BDF8" strokeWidth="2" />
                <line x1="14" y1="28" x2="42" y2="28" stroke="#38BDF8" strokeWidth="2" />
              </svg>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff' }}>IT & Non IT Global Roles</h3>
                <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>
                  Discover Openings Across Software, Cloud, Finance, Human Resources, Marketing, Sales, and Operations in MNCs and Startups.
                </p>
              </div>
            </div>

            <div
              className="landing-feature-card"
              onClick={() => onRequireAuth('login', 'pipeline')}
              style={{
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid #283548',
                borderRadius: '18px',
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px'
              }}
            >
              <svg width="52" height="52" viewBox="0 0 56 56" fill="none" xmlns={svgNs} style={{ flexShrink: 0 }}>
                <rect width="56" height="56" rx="14" fill="rgba(16,185,129,0.18)" />
                <rect x="14" y="16" width="7" height="24" rx="2.5" fill="#34D399" />
                <rect x="24.5" y="21" width="7" height="19" rx="2.5" fill="#10B981" />
                <rect x="35" y="14" width="7" height="26" rx="2.5" fill="#6EE7B7" />
              </svg>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff' }}>Structured Tracked Jobs</h3>
                <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>
                  Organize Every Opportunity Across Trying to Apply, Applied, Interviewing, and Offer Received Stages.
                </p>
              </div>
            </div>

            <div
              className="landing-feature-card"
              onClick={() => onRequireAuth('login', 'discover')}
              style={{
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid #283548',
                borderRadius: '18px',
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px'
              }}
            >
              <svg width="52" height="52" viewBox="0 0 56 56" fill="none" xmlns={svgNs} style={{ flexShrink: 0 }}>
                <rect width="56" height="56" rx="14" fill="rgba(99,102,241,0.2)" />
                <path d="M28 14L31.2 24.8L42 28L31.2 31.2L28 42L24.8 31.2L14 28L24.8 24.8L28 14Z" stroke="#A5B4FC" strokeWidth="2.5" strokeLinejoin="round" />
              </svg>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff' }}>Dedicated Job AI Assistant</h3>
                <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>
                  Get Direct Answers About Job Openings, Company Roles, and Requirements with One-Click Navigation to Live Listings.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section style={{
          background: '#111827',
          border: '1px solid #283548',
          borderRadius: '20px',
          padding: '24px 28px',
          boxShadow: '0 18px 45px rgba(0,0,0,0.45)',
          display: 'grid',
          gap: '16px'
        }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onRequireAuth('login', 'discover');
            }}
            className="filter-bar-5col"
          >
            <input
              placeholder="Search Company..."
              value={companyFilter}
              onChange={e => setCompanyFilter(e.target.value)}
            />
            <input
              placeholder="Job Role or Skill..."
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
            />
            <select value={domainFilter} onChange={e => setDomainFilter(e.target.value)}>
              <option value="ALL">Categories (IT & Non IT)</option>
              <option value="IT">IT Jobs</option>
              <option value="NON_IT">Non IT Jobs</option>
            </select>
            <select
              value={selectedCountryCode}
              onChange={e => {
                setSelectedCountryCode(e.target.value);
                setSelectedCity('All Cities');
              }}
            >
              {countries.map(c => (
                <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
              ))}
            </select>
            <select
              value={selectedCity}
              onChange={e => setSelectedCity(e.target.value)}
            >
              {currentCountry.cities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary" style={{ padding: '10px 20px', whiteSpace: 'nowrap', justifyContent: 'center' }}>
              Search Jobs →
            </button>
          </form>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button type="button" className="btn btn-success" style={{ padding: '11px 22px' }} onClick={() => onRequireAuth('login', 'discover')}>
                🔍 Explore All Openings
              </button>
              <button type="button" className="btn btn-ghost" style={{ padding: '11px 22px' }} onClick={() => onRequireAuth('login', 'discover')}>
                Sign In
              </button>
            </div>
            <span style={{ fontSize: '13px', color: '#94a3b8' }}>
              Sign in to View Full Job Descriptions, Apply Directly, and Track Your Applications.
            </span>
          </div>
        </section>
      </main>

      <footer className="site-footer" style={{ width: '100%' }}>
        <div className="footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BrandLogo size={24} />
            <span>© 2026 CloudTrack AI. All Rights Reserved.</span>
          </div>
          <div className="footer-links">
            <button type="button" className="footer-link" onClick={() => setSupportNotice(!supportNotice)}>
              Help & Support
            </button>
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span style={{ color: '#10b981', fontWeight: 600 }}>● All Systems Operational</span>
          </div>
        </div>
        {supportNotice && (
          <div style={{ maxWidth: '1340px', margin: '10px auto 0', color: '#a5b4fc', fontSize: '12px' }}>
            Need Assistance? Sign in or Create an Account to Submit a Direct Support Request to Our Team.
          </div>
        )}
      </footer>
    </div>
  );
}
