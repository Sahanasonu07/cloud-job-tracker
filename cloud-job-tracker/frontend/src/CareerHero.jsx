import React from 'react';

export default function CareerHero({ userName, onDiscoverClick, onTrackerClick, onAiClick }) {
  const svgNs = ['http://', 'www.w3.org', '/2000/svg'].join('');

  return (
    <section className="hero-banner">
      <div>
        <div className="hero-badge">
          <span>✦</span>
          <span>Smart Career Command Center</span>
        </div>
        <h2 className="hero-title">
          Welcome Back, {userName} — Turn Every Application into an Offer
        </h2>
        <p className="hero-sub">
          Discover Verified IT and Non IT Openings Across Global MNCs and Startups, Organize Every Stage of Your Application Pipeline, and Explore Job Details with AI Assistance.
        </p>
        <div className="hero-quote">
          “Opportunities Do Not Happen by Chance — They Are Built Through Clarity, Consistency, and Preparation.”
        </div>
      </div>

      <div className="hero-visual-grid">
        <div className="hero-visual-card" onClick={onDiscoverClick} title="Browse Live Job Openings">
          <svg width="46" height="46" viewBox="0 0 48 48" fill="none" xmlns={svgNs}>
            <rect width="48" height="48" rx="12" fill="rgba(14,165,233,0.16)" />
            <circle cx="24" cy="24" r="12" stroke="#38BDF8" strokeWidth="2.4" />
            <ellipse cx="24" cy="24" rx="5.5" ry="12" stroke="#38BDF8" strokeWidth="2" />
            <line x1="12" y1="24" x2="36" y2="24" stroke="#38BDF8" strokeWidth="2" />
          </svg>
          <div className="hero-visual-label">IT & Non IT Jobs</div>
          <div className="hero-visual-caption">MNCs & Startups by City</div>
        </div>

        <div className="hero-visual-card" onClick={onTrackerClick} title="View Tracked Jobs">
          <svg width="46" height="46" viewBox="0 0 48 48" fill="none" xmlns={svgNs}>
            <rect width="48" height="48" rx="12" fill="rgba(16,185,129,0.16)" />
            <rect x="12" y="14" width="6" height="20" rx="2" fill="#34D399" />
            <rect x="21" y="18" width="6" height="16" rx="2" fill="#10B981" />
            <rect x="30" y="12" width="6" height="22" rx="2" fill="#6EE7B7" />
          </svg>
          <div className="hero-visual-label">Tracked Jobs</div>
          <div className="hero-visual-caption">Saved, Applied & Offers</div>
        </div>

        <div className="hero-visual-card" onClick={onAiClick} title="Open AI Job Assistant">
          <svg width="46" height="46" viewBox="0 0 48 48" fill="none" xmlns={svgNs}>
            <rect width="48" height="48" rx="12" fill="rgba(99,102,241,0.18)" />
            <path d="M24 12L26.8 21.2L36 24L26.8 26.8L24 36L21.2 26.8L12 24L21.2 21.2L24 12Z" stroke="#A5B4FC" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
          <div className="hero-visual-label">Job AI Assistant</div>
          <div className="hero-visual-caption">Instant Job Details Q&A</div>
        </div>
      </div>
    </section>
  );
}
