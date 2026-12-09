import React from 'react';
import { useApp } from '../../context/AppContext';

export default function MobileBottomNav() {
  const { activeView, navigateTo, hasPermission } = useApp();

  const allItems = [
    {
      key: 'dashboard',
      module: 'org_dashboard',
      label: 'Home',
      isActive: activeView === 'dashboard',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      ),
    },
    {
      key: 'events',
      module: 'events',
      label: 'Events',
      isActive: ['events', 'eventDetails', 'eventPasses', 'tickets', 'createEvent'].includes(activeView),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="3" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
    },
    {
      key: 'needs',
      module: 'needs',
      label: 'Needs',
      isActive: ['needs', 'createNeed'].includes(activeView),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      ),
    },
    {
      key: 'careers',
      module: 'careers',
      label: 'Careers',
      isActive: ['careers', 'careerDetails', 'jobApplicants', 'applicantDetails', 'createOpportunity'].includes(activeView),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
    },
    {
      key: 'schemes',
      module: 'schemes',
      label: 'Schemes',
      isActive: ['schemes', 'schemeDetails', 'schemeApplicationDetails', 'createScheme'].includes(activeView),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      ),
    },
    {
      key: 'orgProfile',
      module: 'org_profile',
      label: 'Profile',
      isActive: ['orgProfile', 'settings'].includes(activeView),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      ),
    },
  ];

  const items = allItems.filter((item) => hasPermission(item.module, 'canView'));

  return (
    <nav className="kn-mobile-bottom-nav" aria-label="Primary Mobile Navigation">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`kn-bottom-nav-item ${item.isActive ? 'active' : ''}`}
          aria-current={item.isActive ? 'page' : undefined}
          onClick={() => navigateTo(item.key)}
        >
          <span className="kn-bottom-nav-pill">{item.icon}</span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
