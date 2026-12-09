import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  useApp,
  normalizeEvent,
  normalizeJob,
  normalizeScheme,
} from '../context/AppContext';
import organizationsApi from '../api/organizationsApi';
import eventsApi from '../api/eventsApi';
import jobsApi from '../api/jobsApi';
import schemesApi from '../api/schemesApi';
import { getEventPoster, getJobPoster } from '../data/initialData';
import {
  SkeletonLine,
  SkeletonCircle,
  SkeletonBox,
  SkeletonPill,
} from '../components/skeletons';
import defaultOrgBanner from '../assets/banners/org-default-banner.jpg';

const PROFILE_TABS = [
  { key: 'about', label: 'About' },
  { key: 'posts', label: 'Posts' },
  { key: 'events', label: 'Events' },
  { key: 'careers', label: 'Careers' },
  { key: 'schemes', label: 'Schemes' },
];

function formatHref(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function formatDate(dateVal) {
  if (!dateVal) return '—';
  const parsed = new Date(dateVal);
  if (Number.isNaN(parsed.getTime())) return String(dateVal);
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function resolveKnotnexId(profile, currentUser) {
  if (profile?.knotnex_id && String(profile.knotnex_id).trim()) {
    return String(profile.knotnex_id).trim().toLowerCase();
  }
  const raw = String(
    profile?.slug || currentUser?.username || profile?.organization_slug || ''
  )
    .trim()
    .replace(/^@+/, '');
  if (raw) {
    return /@knotnex$/i.test(raw)
      ? raw.toLowerCase()
      : `${raw.toLowerCase()}@knotnex`;
  }
  const idSeed = profile?.id || currentUser?.id || '';
  if (idSeed) {
    const cleanSeed = String(idSeed).replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase();
    if (cleanSeed) return `org-${cleanSeed}@knotnex`;
  }
  return 'org@knotnex';
}

function isPublishedItem(item, type) {
  if (!item) return false;
  const approval = String(item.approval_status || '').toUpperCase();
  if (approval === 'REJECTED' || approval === 'DRAFT') return false;
  const status = String(item.status || '').toLowerCase();
  if (status === 'draft' || status === 'rejected' || status === 'cancelled') return false;
  if (type === 'job' && (status === 'closed' || status === 'inactive')) return false;
  if (type === 'scheme' && status === 'inactive') return false;
  return true;
}

function DetailLine({ label, value, href }) {
  const hasValue =
    value !== undefined && value !== null && String(value).trim() !== '';

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        gap: '8px',
        fontSize: '14px',
        lineHeight: 1.55,
      }}
    >
      <span style={{ minWidth: '170px', fontWeight: 600, color: '#4B5563' }}>
        {label}:
      </span>
      {hasValue && href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: '#6336EB',
            fontWeight: 500,
            textDecoration: 'none',
            wordBreak: 'break-word',
          }}
        >
          {value}
        </a>
      ) : (
        <span
          style={{
            color: hasValue ? '#111827' : '#9CA3AF',
            wordBreak: 'break-word',
          }}
        >
          {hasValue ? value : 'Not provided'}
        </span>
      )}
    </div>
  );
}

function TagGroup({ title, items }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <span style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563' }}>
        {title}
      </span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {items.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '5px 12px',
              borderRadius: '9999px',
              backgroundColor: '#F5F3FF',
              border: '1px solid #DDD6FE',
              color: '#4F27C8',
              fontSize: '12.5px',
              fontWeight: 600,
            }}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function EmptyStateCard({ icon, title, subtitle }) {
  return (
    <div
      className="sheets-console-card"
      style={{
        padding: '52px 24px',
        marginBottom: 0,
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
      }}
    >
      <div
        style={{
          width: '54px',
          height: '54px',
          borderRadius: '16px',
          backgroundColor: '#F5F3FF',
          border: '1px solid #EFEBFD',
          color: '#6336EB',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '4px',
        }}
      >
        {icon}
      </div>
      <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#111827', margin: 0 }}>
        {title}
      </h3>
      <p
        style={{
          fontSize: '13.5px',
          color: '#6B7280',
          margin: 0,
          maxWidth: '420px',
          lineHeight: 1.5,
        }}
      >
        {subtitle}
      </p>
    </div>
  );
}

function ProfileTabSkeleton({ tabKey }) {
  if (tabKey === 'about') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div className="sheets-console-card" style={{ padding: '24px 26px', marginBottom: 0 }}>
          <SkeletonLine width="160px" height="18px" style={{ marginBottom: '14px' }} />
          <SkeletonLine width="100%" height="14px" style={{ marginBottom: '8px' }} />
          <SkeletonLine width="92%" height="14px" style={{ marginBottom: '8px' }} />
          <SkeletonLine width="70%" height="14px" />
        </div>
        <div className="sheets-console-card" style={{ padding: '24px 26px', marginBottom: 0 }}>
          <SkeletonLine width="210px" height="18px" style={{ marginBottom: '16px' }} />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
            }}
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonBox key={idx} width="100%" height="66px" radius={12} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {Array.from({ length: 3 }).map((_, idx) => (
        <div
          key={idx}
          className="sheets-console-card"
          style={{ padding: '22px 24px', marginBottom: 0 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
            <SkeletonCircle size={42} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
              <SkeletonLine width="180px" height="15px" />
              <SkeletonLine width="120px" height="12px" />
            </div>
            <SkeletonPill width={74} height={24} />
          </div>
          <SkeletonLine width="100%" height="13px" style={{ marginBottom: '8px' }} />
          <SkeletonLine width="78%" height="13px" style={{ marginBottom: '14px' }} />
          <div style={{ display: 'flex', gap: '10px' }}>
            <SkeletonPill width={90} height={22} />
            <SkeletonPill width={110} height={22} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function OrgProfileView() {
  const {
    orgProfile,
    currentUser,
    userCategory,
    events,
    jobs,
    schemes,
    contentPosts,
    refreshOrgProfile,
    selectEvent,
    selectJob,
    selectScheme,
    logout,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState('about');
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isTabLoading, setIsTabLoading] = useState(false);
  const [failedLogoUrl, setFailedLogoUrl] = useState('');
  const [failedCoverUrl, setFailedCoverUrl] = useState('');
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);

  useEffect(() => {
    if (!isPhotoModalOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsPhotoModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPhotoModalOpen]);

  // Live tab data states (initialized from AppContext, refreshed cleanly on tab switch)
  const [tabPosts, setTabPosts] = useState(() =>
    Array.isArray(contentPosts) ? contentPosts : []
  );
  const [tabEvents, setTabEvents] = useState(() =>
    Array.isArray(events) ? events : []
  );
  const [tabJobs, setTabJobs] = useState(() => (Array.isArray(jobs) ? jobs : []));
  const [tabSchemes, setTabSchemes] = useState(() =>
    Array.isArray(schemes) ? schemes : []
  );

  useEffect(() => {
    if (Array.isArray(contentPosts) && contentPosts.length > 0 && tabPosts.length === 0) {
      setTabPosts(contentPosts);
    }
  }, [contentPosts, tabPosts.length]);

  useEffect(() => {
    if (Array.isArray(events)) setTabEvents(events);
  }, [events]);

  useEffect(() => {
    if (Array.isArray(jobs)) setTabJobs(jobs);
  }, [jobs]);

  useEffect(() => {
    if (Array.isArray(schemes)) setTabSchemes(schemes);
  }, [schemes]);

  useEffect(() => {
    let isMounted = true;
    const syncProfile = async () => {
      if (!refreshOrgProfile) return;
      setIsProfileLoading(true);
      try {
        await refreshOrgProfile();
      } finally {
        if (isMounted) setIsProfileLoading(false);
      }
    };
    syncProfile();
    return () => {
      isMounted = false;
    };
    // Run once on mount to keep profile synced with Mobile/backend source of truth
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const profile = orgProfile || {};
  const orgId = profile.id || currentUser?.orgId || null;
  const authorId = profile.owner_id || currentUser?.id || orgId || null;

  const fetchTabData = useCallback(
    async (tabKey) => {
      if (tabKey === 'about') {
        if (!refreshOrgProfile) return;
        setIsTabLoading(true);
        try {
          await refreshOrgProfile();
        } finally {
          setIsTabLoading(false);
        }
        return;
      }

      if (tabKey === 'posts') {
        if (!authorId) return;
        setIsTabLoading(true);
        try {
          const list = await organizationsApi.getContentPosts(authorId);
          setTabPosts(Array.isArray(list) ? list : []);
        } catch {
          setTabPosts([]);
        } finally {
          setIsTabLoading(false);
        }
        return;
      }

      if (tabKey === 'events') {
        if (!orgId) return;
        setIsTabLoading(true);
        try {
          const list = await eventsApi.getOrgEvents(orgId);
          setTabEvents(Array.isArray(list) ? list.map(normalizeEvent) : []);
        } catch {
          setTabEvents([]);
        } finally {
          setIsTabLoading(false);
        }
        return;
      }

      if (tabKey === 'careers') {
        if (!orgId) return;
        setIsTabLoading(true);
        try {
          const list = await jobsApi.getOrgJobs(orgId);
          setTabJobs(Array.isArray(list) ? list.map(normalizeJob) : []);
        } catch {
          setTabJobs([]);
        } finally {
          setIsTabLoading(false);
        }
        return;
      }

      if (tabKey === 'schemes') {
        if (!orgId) return;
        setIsTabLoading(true);
        try {
          const list = await schemesApi.getOrgSchemes(orgId);
          setTabSchemes(Array.isArray(list) ? list.map(normalizeScheme) : []);
        } catch {
          setTabSchemes([]);
        } finally {
          setIsTabLoading(false);
        }
      }
    },
    [authorId, orgId, refreshOrgProfile]
  );

  const handleTabSelect = (tabKey) => {
    if (tabKey === activeTab) return;
    setActiveTab(tabKey);
    fetchTabData(tabKey);
  };

  // Load posts count proactively once authorId is available
  useEffect(() => {
    let isMounted = true;
    if (!authorId) return undefined;
    organizationsApi
      .getContentPosts(authorId)
      .then((list) => {
        if (isMounted && Array.isArray(list)) {
          setTabPosts(list);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [authorId]);

  const orgName =
    profile.name ||
    profile.registered_org_name ||
    currentUser?.fullName ||
    currentUser?.full_name ||
    'Organization';
  const knotnexId = resolveKnotnexId(profile, currentUser);
  const orgType = profile.type || profile.organization_type || '';
  const orgCategory =
    profile.category ||
    userCategory?.name ||
    profile.user_category_code ||
    orgType ||
    '';

  const rawLogoUrl =
    profile.logo_url || profile.organization_logo || currentUser?.avatar_url || '';
  const rawCoverUrl = profile.cover_url || '';
  const logoUrl = rawLogoUrl && failedLogoUrl !== rawLogoUrl ? rawLogoUrl : '';
  const hasCustomCover = Boolean(rawCoverUrl && failedCoverUrl !== rawCoverUrl);
  const coverUrl = hasCustomCover ? rawCoverUrl : defaultOrgBanner;

  const isVerified =
    Boolean(profile.is_verified) ||
    String(profile.verification_status || '').toUpperCase() === 'APPROVED';

  const contactEmail = profile.contact_email || currentUser?.email || '';
  const contactPhone = profile.contact_phone || currentUser?.phone || '';
  const website = profile.website || '';
  const websiteHref = formatHref(website);

  const locationSummary = [profile.city, profile.district, profile.state, profile.country]
    .filter((v, i, arr) => v && arr.indexOf(v) === i)
    .join(', ');

  const aboutText = profile.about || profile.bio || '';
  const missionText = profile.mission || '';
  const visionText = profile.vision || '';

  const services = Array.isArray(profile.services) ? profile.services : [];
  const keyActivities = Array.isArray(profile.key_activities) ? profile.key_activities : [];
  const areasOfOperation = Array.isArray(profile.areas_of_operation)
    ? profile.areas_of_operation
    : [];
  const achievements = Array.isArray(profile.achievements) ? profile.achievements : [];

  const socialEntries = Object.entries(
    profile.social_links && typeof profile.social_links === 'object'
      ? profile.social_links
      : {}
  ).filter(([, val]) => typeof val === 'string' && val.trim() !== '');

  const verificationDocs = (() => {
    const list = [];
    if (Array.isArray(profile.documents)) {
      profile.documents.forEach((doc, idx) => {
        if (typeof doc === 'string' && doc.trim()) {
          list.push({ name: `Document ${idx + 1}`, url: doc.trim() });
        } else if (doc && typeof doc === 'object') {
          const url = doc.url || doc.fileUrl || doc.path || '';
          const name = doc.name || doc.title || doc.type || `Document ${idx + 1}`;
          if (url || name) list.push({ name, url });
        }
      });
    }
    if (list.length === 0 && Array.isArray(profile.document_urls)) {
      profile.document_urls.forEach((url, idx) => {
        if (typeof url === 'string' && url.trim()) {
          list.push({ name: `Verification Document ${idx + 1}`, url: url.trim() });
        }
      });
    }
    return list;
  })();

  const publishedEvents = useMemo(
    () => tabEvents.filter((evt) => isPublishedItem(evt, 'event')),
    [tabEvents]
  );
  const availableJobs = useMemo(
    () => tabJobs.filter((job) => isPublishedItem(job, 'job')),
    [tabJobs]
  );
  const publishedSchemes = useMemo(
    () => tabSchemes.filter((scm) => isPublishedItem(scm, 'scheme')),
    [tabSchemes]
  );

  const followersCount = Number(profile.followers_count ?? 0);
  const followingCount = Number(profile.following_count ?? 0);
  const postsCount = Math.max(Number(profile.posts_count ?? 0), tabPosts.length);

  const handleCopyKnotnexId = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(knotnexId);
        showToast?.(`Copied KnotNex ID: ${knotnexId}`, 'success');
      }
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <section className="app-view active" id="viewOrgProfile">
      {/* Top Page Bar */}
      <header className="content-header">
        <div className="header-title-group">
          <div className="header-icon-box">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 21h18" />
              <path d="M5 21V7l8-4v18" />
              <path d="M19 21V11l-6-4" />
              <path d="M9 9v.01" />
              <path d="M9 12v.01" />
              <path d="M9 15v.01" />
              <path d="M9 18v.01" />
            </svg>
          </div>
          <div className="header-text-group">
            <h1 className="page-title">Organisation Profile</h1>
          </div>
        </div>
        <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className="btn-settings-logout-action"
            id="btnOrgProfileLogout"
            onClick={logout}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Log out</span>
          </button>
        </div>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* 1. Mobile-Style Public Profile Header Card + Underlined Navigation Tabs */}
        <div
          className="sheets-console-card"
          style={{ padding: 0, overflow: 'hidden', marginBottom: 0 }}
        >
          {/* Cover Banner */}
          <div
            style={{
              height: '210px',
              width: '100%',
              background: '#F5F3FF',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <img
              src={coverUrl}
              alt={`${orgName} cover`}
              onError={hasCustomCover ? () => setFailedCoverUrl(rawCoverUrl) : undefined}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: hasCustomCover ? 'center center' : 'center bottom',
                display: 'block',
              }}
            />
          </div>

          {/* Profile Identity Section */}
          <div style={{ padding: '0 26px 20px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px',
                marginTop: '-44px',
                position: 'relative',
                zIndex: 2,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
                {/* Organisation Avatar / Logo */}
                <div
                  role={logoUrl ? 'button' : undefined}
                  tabIndex={logoUrl ? 0 : undefined}
                  title={logoUrl ? 'View profile photo' : undefined}
                  aria-label={logoUrl ? `View ${orgName} profile photo` : undefined}
                  onClick={() => {
                    if (logoUrl) setIsPhotoModalOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (logoUrl && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      setIsPhotoModalOpen(true);
                    }
                  }}
                  style={{
                    width: '92px',
                    height: '92px',
                    borderRadius: '22px',
                    border: '4px solid #FFFFFF',
                    backgroundColor: '#6336EB',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '34px',
                    fontWeight: 700,
                    overflow: 'hidden',
                    boxShadow: '0 4px 14px rgba(26, 26, 46, 0.12)',
                    flexShrink: 0,
                    cursor: logoUrl ? 'pointer' : 'default',
                  }}
                >
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={orgName}
                      onError={() => setFailedLogoUrl(rawLogoUrl)}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    orgName.charAt(0).toUpperCase()
                  )}
                </div>

                {/* Name, Verified Badge & KnotNex ID */}
                <div style={{ paddingTop: '48px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2
                      style={{
                        fontSize: '22px',
                        fontWeight: 700,
                        color: '#111827',
                        margin: 0,
                        letterSpacing: '-0.2px',
                      }}
                    >
                      {orgName}
                    </h2>
                    {isVerified && (
                      <span
                        title="Verified Organisation"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          backgroundColor: '#EFEBFD',
                          color: '#6336EB',
                          fontSize: '12px',
                          fontWeight: 700,
                        }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Verified
                      </span>
                    )}
                  </div>

                  {/* KnotNex ID + Category + Location */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                      marginTop: '6px',
                      fontSize: '13px',
                      color: '#4B5563',
                    }}
                  >
                    <button
                      type="button"
                      onClick={handleCopyKnotnexId}
                      title="Copy KnotNex ID"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: 0,
                        background: 'none',
                        border: 'none',
                        color: '#4B5563',
                        fontSize: '13px',
                        fontWeight: 500,
                        fontFamily: 'inherit',
                        cursor: 'pointer',
                      }}
                    >
                      <span>{knotnexId}</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    </button>

                    {orgCategory && (
                      <span
                        style={{
                          backgroundColor: '#F3F4F6',
                          color: '#374151',
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}
                      >
                        {orgCategory}
                      </span>
                    )}

                    {orgType && orgType !== orgCategory && (
                      <span
                        style={{
                          backgroundColor: '#F3F4F6',
                          color: '#374151',
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}
                      >
                        {orgType}
                      </span>
                    )}

                    {locationSummary && (
                      <span style={{ color: '#6B7280', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        {locationSummary}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Mobile-Parity Counters */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '18px',
                  flexWrap: 'wrap',
                  paddingTop: '10px',
                }}
              >
                {[
                  { label: 'Followers', value: followersCount },
                  { label: 'Following', value: followingCount },
                  { label: 'Posts', value: postsCount },
                  { label: 'Events', value: publishedEvents.length },
                ].map((metric) => (
                  <div key={metric.label} style={{ textAlign: 'center', minWidth: '58px' }}>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: '#111827' }}>
                      {metric.value}
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 500, color: '#6B7280' }}>
                      {metric.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bio / Summary */}
            {aboutText && (
              <p
                style={{
                  margin: '16px 0 0',
                  fontSize: '13.5px',
                  lineHeight: 1.55,
                  color: '#4B5563',
                  maxWidth: '820px',
                }}
              >
                {aboutText}
              </p>
            )}

            {/* Quick Contact Strip */}
            {(contactEmail || contactPhone || website) && (
              <div
                style={{
                  marginTop: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '18px',
                  fontSize: '13px',
                  color: '#4B5563',
                }}
              >
                {contactEmail && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6336EB" strokeWidth="2">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                    {contactEmail}
                  </span>
                )}
                {contactPhone && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6336EB" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    {contactPhone}
                  </span>
                )}
                {website && (
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: '#6336EB',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6336EB" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="2" y1="12" x2="22" y2="12" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                    {website}
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Horizontal Underlined Navigation Tabs (Mobile Reference Style) */}
          <div
            role="tablist"
            aria-label="Organisation profile sections"
            style={{
              display: 'flex',
              alignItems: 'center',
              borderTop: '1px solid #E5E7EB',
              padding: '0 16px',
              overflowX: 'auto',
              backgroundColor: '#FFFFFF',
            }}
          >
            {PROFILE_TABS.map((tab) => {
              const isSelected = activeTab === tab.key;
              const countMap = {
                posts: tabPosts.length,
                events: publishedEvents.length,
                careers: availableJobs.length,
                schemes: publishedSchemes.length,
              };
              const count = countMap[tab.key];

              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  id={`orgProfileTab-${tab.key}`}
                  onClick={() => handleTabSelect(tab.key)}
                  style={{
                    position: 'relative',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '14px 20px',
                    background: 'transparent',
                    border: 'none',
                    borderBottom: isSelected
                      ? '2.5px solid #6336EB'
                      : '2.5px solid transparent',
                    color: isSelected ? '#6336EB' : '#6B7280',
                    fontSize: '14px',
                    fontWeight: isSelected ? 700 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'color 0.16s ease, border-color 0.16s ease',
                  }}
                >
                  <span>{tab.label}</span>
                  {typeof count === 'number' && count > 0 && (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: '9999px',
                        backgroundColor: isSelected ? '#EFEBFD' : '#F3F4F6',
                        color: isSelected ? '#6336EB' : '#4B5563',
                      }}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Tab Content */}
        {(isProfileLoading && !profile.name) || isTabLoading ? (
          <ProfileTabSkeleton tabKey={activeTab} />
        ) : (
          <>
            {/* TAB 1: ABOUT */}
            {activeTab === 'about' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Overview / About & Mission / Vision */}
                <div className="sheets-console-card" style={{ padding: '24px 26px', marginBottom: 0 }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#111827', margin: '0 0 12px' }}>
                    About Organisation
                  </h3>
                  {aboutText ? (
                    <p
                      style={{
                        fontSize: '14px',
                        lineHeight: 1.65,
                        color: '#4B5563',
                        margin: 0,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {aboutText}
                    </p>
                  ) : (
                    <p style={{ fontSize: '13.5px', color: '#9CA3AF', margin: 0 }}>
                      No description provided.
                    </p>
                  )}

                  {(missionText || visionText) && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: '16px',
                        marginTop: '20px',
                      }}
                    >
                      {missionText && (
                        <div
                          style={{
                            padding: '16px 18px',
                            backgroundColor: '#F8FAFC',
                            borderRadius: '12px',
                            border: '1px solid #E5E7EB',
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 10px',
                              borderRadius: '6px',
                              backgroundColor: '#6336EB',
                              color: '#FFFFFF',
                              fontSize: '11px',
                              fontWeight: 700,
                              marginBottom: '10px',
                            }}
                          >
                            Mission
                          </span>
                          <p style={{ fontSize: '13.5px', color: '#4B5563', lineHeight: 1.6, margin: 0 }}>
                            {missionText}
                          </p>
                        </div>
                      )}

                      {visionText && (
                        <div
                          style={{
                            padding: '16px 18px',
                            backgroundColor: '#F8FAFC',
                            borderRadius: '12px',
                            border: '1px solid #E5E7EB',
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 10px',
                              borderRadius: '6px',
                              backgroundColor: '#6336EB',
                              color: '#FFFFFF',
                              fontSize: '11px',
                              fontWeight: 700,
                              marginBottom: '10px',
                            }}
                          >
                            Vision
                          </span>
                          <p style={{ fontSize: '13.5px', color: '#4B5563', lineHeight: 1.6, margin: 0 }}>
                            {visionText}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Organisation & Registration Details (Line-by-Line, No Containers) */}
                <div className="sheets-console-card" style={{ padding: '24px 26px', marginBottom: 0 }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#111827', margin: '0 0 14px' }}>
                    Organisation &amp; Registration Details
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <DetailLine label="KnotNex ID" value={knotnexId} />
                    <DetailLine label="Organisation Name" value={orgName} />
                    <DetailLine label="Organisation Type" value={orgType || orgCategory} />
                    <DetailLine label="Category / Sector" value={profile.sectorCode || orgCategory} />
                    <DetailLine label="Registration / Tax ID" value={profile.registration_number} />
                    <DetailLine label="Established Year" value={profile.established_year} />
                    <DetailLine label="Primary Contact Person" value={profile.primary_contact_person} />
                    <DetailLine
                      label="Verification Status"
                      value={
                        isVerified
                          ? 'Verified Organisation'
                          : profile.verification_status || 'Pending Verification'
                      }
                    />
                    <DetailLine label="Registered On" value={formatDate(profile.created_at)} />
                  </div>
                </div>

                {/* Contact Information (Mobile Parity, Line-by-Line, No Containers) */}
                <div className="sheets-console-card" style={{ padding: '24px 26px', marginBottom: 0 }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#111827', margin: '0 0 14px' }}>
                    Contact Information
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <DetailLine label="Email" value={contactEmail} />
                    <DetailLine label="Phone" value={contactPhone} />
                    <DetailLine label="Website" value={website} href={websiteHref} />
                    {(locationSummary || profile.address) && (
                      <DetailLine label="Location" value={locationSummary || profile.address} />
                    )}

                    {socialEntries.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'baseline',
                          flexWrap: 'wrap',
                          gap: '8px',
                          fontSize: '14px',
                          lineHeight: 1.55,
                        }}
                      >
                        <span style={{ minWidth: '170px', fontWeight: 600, color: '#4B5563' }}>
                          Social Links:
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                          {socialEntries.map(([platform, url]) => (
                            <a
                              key={platform}
                              href={formatHref(url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: '#6336EB',
                                fontWeight: 500,
                                textDecoration: 'none',
                                textTransform: 'capitalize',
                              }}
                            >
                              {platform}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Services & Operations */}
                {(services.length > 0 ||
                  keyActivities.length > 0 ||
                  areasOfOperation.length > 0 ||
                  achievements.length > 0) && (
                  <div className="sheets-console-card" style={{ padding: '24px 26px', marginBottom: 0 }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#111827', margin: '0 0 16px' }}>
                      Services &amp; Operations
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <TagGroup title="Services" items={services} />
                      <TagGroup title="Key Activities" items={keyActivities} />
                      <TagGroup title="Areas of Operation" items={areasOfOperation} />
                      <TagGroup title="Highlights &amp; Achievements" items={achievements} />
                    </div>
                  </div>
                )}

                {/* Verification Documents */}
                {verificationDocs.length > 0 && (
                  <div className="sheets-console-card" style={{ padding: '24px 26px', marginBottom: 0 }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#111827', margin: '0 0 14px' }}>
                      Submitted Verification Documents
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {verificationDocs.map((doc, idx) => (
                        <div
                          key={`${doc.name}-${idx}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            padding: '12px 14px',
                            backgroundColor: '#F8FAFC',
                            border: '1px solid #E5E7EB',
                            borderRadius: '10px',
                          }}
                        >
                          <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>
                            {doc.name}
                          </span>
                          {doc.url ? (
                            <a
                              href={formatHref(doc.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontSize: '12.5px',
                                fontWeight: 600,
                                color: '#6336EB',
                                textDecoration: 'none',
                              }}
                            >
                              View Document
                            </a>
                          ) : (
                            <span style={{ fontSize: '12px', color: '#16A34A', fontWeight: 600 }}>
                              Submitted
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: POSTS */}
            {activeTab === 'posts' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {tabPosts.length === 0 ? (
                  <EmptyStateCard
                    icon={
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                      </svg>
                    }
                    title="No posts published yet"
                    subtitle="Community updates, articles, and feed posts shared by this organisation will appear here."
                  />
                ) : (
                  tabPosts.map((post, idx) => {
                    const postText = post.caption || post.content || post.body || post.title || '';
                    const mediaList = Array.isArray(post.media_urls) ? post.media_urls.filter(Boolean) : [];
                    return (
                      <article
                        key={post.id || idx}
                        className="sheets-console-card"
                        style={{ padding: '20px 24px', marginBottom: 0 }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                          <div
                            style={{
                              width: '42px',
                              height: '42px',
                              borderRadius: '12px',
                              backgroundColor: '#6336EB',
                              color: '#FFFFFF',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '15px',
                              overflow: 'hidden',
                              flexShrink: 0,
                            }}
                          >
                            {post.author_avatar || logoUrl ? (
                              <img
                                src={post.author_avatar || logoUrl}
                                alt={post.author_name || orgName}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              orgName.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '14.5px', fontWeight: 700, color: '#111827' }}>
                                {post.author_name || orgName}
                              </span>
                              <span
                                style={{
                                  fontSize: '13px',
                                  color: '#6B7280',
                                  fontFamily: 'inherit',
                                  fontWeight: 500,
                                }}
                              >
                                {knotnexId}
                              </span>
                            </div>
                            <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '2px' }}>
                              {formatDate(post.created_at || post.date)}
                              {post.category ? ` • ${post.category}` : ''}
                            </div>
                          </div>
                        </div>

                        {postText && (
                          <p
                            style={{
                              fontSize: '14px',
                              lineHeight: 1.6,
                              color: '#374151',
                              margin: '0 0 12px',
                              whiteSpace: 'pre-line',
                            }}
                          >
                            {postText}
                          </p>
                        )}

                        {mediaList.length > 0 && (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns:
                                mediaList.length === 1
                                  ? 'minmax(0, 1fr)'
                                  : 'repeat(auto-fill, minmax(180px, 1fr))',
                              gap: '10px',
                              marginBottom: '12px',
                            }}
                          >
                            {mediaList.map((mediaUrl, mIdx) => (
                              <img
                                key={`${mediaUrl}-${mIdx}`}
                                src={mediaUrl}
                                alt={`Post attachment ${mIdx + 1}`}
                                style={{
                                  width: '100%',
                                  maxHeight: '260px',
                                  borderRadius: '12px',
                                  objectFit: 'cover',
                                  border: '1px solid #E5E7EB',
                                }}
                              />
                            ))}
                          </div>
                        )}

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '18px',
                            paddingTop: '12px',
                            borderTop: '1px solid #F3F4F6',
                            fontSize: '12.5px',
                            color: '#6B7280',
                            fontWeight: 500,
                          }}
                        >
                          <span>{Number(post.likes_count || 0)} Likes</span>
                          <span>{Number(post.comments_count || 0)} Comments</span>
                          <span>{Number(post.shares_count || 0)} Shares</span>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 3: EVENTS */}
            {activeTab === 'events' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {publishedEvents.length === 0 ? (
                  <EmptyStateCard
                    icon={
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="3" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    }
                    title="No events published yet"
                    subtitle="Published events hosted by this organisation will appear here."
                  />
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                      gap: '16px',
                    }}
                  >
                    {publishedEvents.map((evt) => {
                      const posterSrc = evt.coverUrl || getEventPoster(evt);
                      const isFree = Boolean(evt.is_free || Number(evt.ticketPrice || 0) === 0);
                      return (
                        <div
                          key={evt.id}
                          className="sheets-console-card"
                          style={{
                            padding: 0,
                            overflow: 'hidden',
                            marginBottom: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            cursor: selectEvent ? 'pointer' : 'default',
                          }}
                          onClick={() => selectEvent && selectEvent(evt.id)}
                        >
                          <div style={{ height: '148px', backgroundColor: '#F5F3FF', overflow: 'hidden' }}>
                            <img
                              src={posterSrc}
                              alt={evt.title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                            />
                          </div>
                          <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                              <span
                                style={{
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  color: '#6336EB',
                                  backgroundColor: '#EFEBFD',
                                  padding: '3px 9px',
                                  borderRadius: '9999px',
                                }}
                              >
                                {evt.category || 'Event'}
                              </span>
                              <span
                                style={{
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  color: isFree ? '#15803D' : '#4F27C8',
                                  backgroundColor: isFree ? '#DCFCE7' : '#F5F3FF',
                                  padding: '3px 9px',
                                  borderRadius: '9999px',
                                }}
                              >
                                {isFree ? 'Free' : `₹${evt.ticketPrice}`}
                              </span>
                            </div>

                            <h4 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#111827' }}>
                              {evt.title}
                            </h4>

                            {evt.description && (
                              <p
                                style={{
                                  margin: 0,
                                  fontSize: '13px',
                                  color: '#4B5563',
                                  lineHeight: 1.5,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                }}
                              >
                                {evt.description}
                              </p>
                            )}

                            <div
                              style={{
                                marginTop: 'auto',
                                paddingTop: '10px',
                                borderTop: '1px solid #F3F4F6',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px',
                                fontSize: '12px',
                                color: '#6B7280',
                              }}
                            >
                              <span>{formatDate(evt.date)}{evt.time ? ` • ${evt.time}` : ''}</span>
                              <span>{evt.location || 'Venue TBD'}</span>
                              <span>
                                {evt.registered || 0} / {evt.capacity || 0} registered
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: CAREERS */}
            {activeTab === 'careers' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {availableJobs.length === 0 ? (
                  <EmptyStateCard
                    icon={
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                      </svg>
                    }
                    title="No career opportunities available yet"
                    subtitle="Open roles and inclusive career opportunities posted by this organisation will appear here."
                  />
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                      gap: '16px',
                    }}
                  >
                    {availableJobs.map((job) => {
                      const posterSrc = getJobPoster(job);
                      return (
                        <div
                          key={job.id}
                          className="sheets-console-card"
                          style={{
                            padding: '20px 22px',
                            marginBottom: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            cursor: selectJob ? 'pointer' : 'default',
                          }}
                          onClick={() => selectJob && selectJob(job.id)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img
                              src={posterSrc}
                              alt={job.title}
                              style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '10px',
                                objectFit: 'cover',
                                border: '1px solid #E5E7EB',
                                flexShrink: 0,
                              }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <h4 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#111827' }}>
                                {job.title}
                              </h4>
                              <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '2px' }}>
                                {job.department} • {job.location}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            <span
                              style={{
                                fontSize: '11.5px',
                                fontWeight: 700,
                                color: '#6336EB',
                                backgroundColor: '#EFEBFD',
                                padding: '3px 9px',
                                borderRadius: '9999px',
                              }}
                            >
                              {job.type || 'Full-time'}
                            </span>
                            {job.salary && (
                              <span
                                style={{
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  color: '#15803D',
                                  backgroundColor: '#DCFCE7',
                                  padding: '3px 9px',
                                  borderRadius: '9999px',
                                }}
                              >
                                {job.salary}
                              </span>
                            )}
                          </div>

                          {job.description && (
                            <p
                              style={{
                                margin: 0,
                                fontSize: '13px',
                                color: '#4B5563',
                                lineHeight: 1.5,
                                display: '-webkit-box',
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {job.description}
                            </p>
                          )}

                          <div
                            style={{
                              marginTop: 'auto',
                              paddingTop: '10px',
                              borderTop: '1px solid #F3F4F6',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              fontSize: '12px',
                              color: '#6B7280',
                            }}
                          >
                            <span>{job.applicantsCount || 0} Applicants</span>
                            <span style={{ color: '#6336EB', fontWeight: 600 }}>View Role</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: SCHEMES */}
            {activeTab === 'schemes' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {publishedSchemes.length === 0 ? (
                  <EmptyStateCard
                    icon={
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                        <line x1="12" y1="9" x2="12" y2="15" />
                        <line x1="9" y1="12" x2="15" y2="12" />
                      </svg>
                    }
                    title="No schemes published yet"
                    subtitle="Grants, scholarships, and welfare support schemes offered by this organisation will appear here."
                  />
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                      gap: '16px',
                    }}
                  >
                    {publishedSchemes.map((scm) => (
                      <div
                        key={scm.id}
                        className="sheets-console-card"
                        style={{
                          padding: 0,
                          overflow: 'hidden',
                          marginBottom: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          cursor: selectScheme ? 'pointer' : 'default',
                        }}
                        onClick={() => selectScheme && selectScheme(scm.id)}
                      >
                        {scm.coverUrl && (
                          <div style={{ height: '132px', backgroundColor: '#F5F3FF', overflow: 'hidden' }}>
                            <img
                              src={scm.coverUrl}
                              alt={scm.title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                            />
                          </div>
                        )}
                        <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                            <span
                              style={{
                                fontSize: '11.5px',
                                fontWeight: 700,
                                color: '#6336EB',
                                backgroundColor: '#EFEBFD',
                                padding: '3px 9px',
                                borderRadius: '9999px',
                              }}
                            >
                              {scm.category || 'Welfare'}
                            </span>
                            {scm.grantAmount && (
                              <span
                                style={{
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                  color: '#15803D',
                                  backgroundColor: '#DCFCE7',
                                  padding: '3px 9px',
                                  borderRadius: '9999px',
                                }}
                              >
                                {scm.grantAmount}
                              </span>
                            )}
                          </div>

                          <h4 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#111827' }}>
                            {scm.title}
                          </h4>

                          {scm.description && (
                            <p
                              style={{
                                margin: 0,
                                fontSize: '13px',
                                color: '#4B5563',
                                lineHeight: 1.5,
                                display: '-webkit-box',
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {scm.description}
                            </p>
                          )}

                          <div
                            style={{
                              marginTop: 'auto',
                              paddingTop: '10px',
                              borderTop: '1px solid #F3F4F6',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              fontSize: '12px',
                              color: '#6B7280',
                            }}
                          >
                            <span>Deadline: {scm.deadline || 'Ongoing'}</span>
                            <span style={{ color: '#6336EB', fontWeight: 600 }}>View Scheme</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {isPhotoModalOpen &&
        logoUrl &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${orgName} profile photo`}
            onClick={() => setIsPhotoModalOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 23, 42, 0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
              zIndex: 10000,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'relative',
                maxWidth: '520px',
                width: '100%',
                backgroundColor: '#FFFFFF',
                borderRadius: '18px',
                padding: '12px',
                boxShadow: '0 24px 48px rgba(15, 23, 42, 0.28)',
              }}
            >
              <button
                type="button"
                aria-label="Close profile photo"
                onClick={() => setIsPhotoModalOpen(false)}
                style={{
                  position: 'absolute',
                  top: '20px',
                  right: '20px',
                  width: '34px',
                  height: '34px',
                  borderRadius: '9999px',
                  border: '1px solid #E5E7EB',
                  backgroundColor: 'rgba(255, 255, 255, 0.94)',
                  color: '#111827',
                  fontSize: '18px',
                  fontWeight: 600,
                  lineHeight: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 2,
                }}
              >
                &times;
              </button>
              <img
                src={logoUrl}
                alt={orgName}
                style={{
                  width: '100%',
                  maxHeight: '75vh',
                  objectFit: 'contain',
                  borderRadius: '12px',
                  display: 'block',
                  backgroundColor: '#F8FAFC',
                }}
              />
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
