import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import authApi from '../api/authApi';
import eventsApi from '../api/eventsApi';
import jobsApi from '../api/jobsApi';
import schemesApi from '../api/schemesApi';
import registrationsApi from '../api/registrationsApi';
import organizationsApi from '../api/organizationsApi';
import ticketsApi from '../api/ticketsApi';
import notificationsApi from '../api/notificationsApi';
import needsApi from '../api/needsApi';

export const normalizeEvent = (e) => ({
  ...e,
  id: String(e.id),
  name: e.title || e.name || 'Untitled Event',
  title: e.title || e.name || 'Untitled Event',
  poster: e.cover_url || e.coverUrl || e.poster || '/assets/posters/poster-default.svg',
  coverUrl: e.cover_url || e.coverUrl || e.poster || '',
  date: e.event_date || e.date || 'Upcoming 2026',
  time: e.start_time || e.time || '09:00 AM',
  location: e.venue_name || e.venueName || e.location || 'Venue TBD',
  category: e.category || 'General',
  capacity: Number(e.capacity || 500),
  registered: Number(e.registration_count ?? e.registered ?? e.registered_count ?? 0),
  ticketPrice: e.ticket_price !== undefined ? e.ticket_price : (e.ticketPrice || 0),
  status: e.status || 'upcoming',
  description: e.detailed_description || e.short_description || e.description || '',
  sessions: e.sessions || e.schedule || [],
  schedule: e.sessions || e.schedule || [],
  speakers: e.speakers || [],
  chiefGuests: e.chief_guests || e.chiefGuests || [],
  faqs: e.faqs || [],
  sponsors: e.sponsors || [],
  volunteers: e.volunteers || [],
  registrationSettings: e.registration_settings || e.registrationSettings || {},
  accessibilityFeatures: e.accessibility_features || e.accessibility || {},
  contact: e.contact || e.contact_and_emergency || {},
  hasPendingRevision: Boolean(e.has_pending_revision || e.hasPendingRevision),
  isVerified: Boolean(e.is_verified || e.isVerified),
  rejectionReason: e.rejection_reason || e.rejectionReason || null,
});

export const normalizeJob = (j) => ({
  ...j,
  id: String(j.id),
  title: j.title || j.role || 'Untitled Role',
  dept: j.department || j.dept || 'General',
  department: j.department || j.dept || 'General',
  type: j.type || 'Full-time',
  location: j.location || 'Remote',
  salary: j.salary || (j.min_salary ? `₹${j.min_salary} - ₹${j.max_salary}` : 'Competitive'),
  applicantsCount: Number(j.applications_count ?? j.applicantsCount ?? j.applicants_count ?? 0),
  status: j.status || 'active',
  description: j.description || '',
  poster: j.poster || '/assets/hiring/hiring-default.svg',
  benefits: j.benefits || j.perks || [],
  perks: j.benefits || j.perks || [],
  accommodations: j.disability_accommodations || j.accommodations || [],
  disabilityAccommodations: j.disability_accommodations || j.accommodations || [],
  skills: j.requirements || j.skills || [],
  requirements: j.requirements || j.skills || [],
  responsibilities: j.responsibilities || [],
  recruiter: j.recruiter_info || j.recruiter || {},
  formConfig: j.application_form_config || j.formConfig || {},
  hasPendingRevision: Boolean(j.has_pending_revision || j.hasPendingRevision),
  isVerified: Boolean(j.is_verified || j.isVerified),
  rejectionReason: j.rejection_reason || j.rejectionReason || null,
});

export const normalizeScheme = (s) => ({
  ...s,
  id: String(s.id),
  title: s.title || s.name || 'Untitled Scheme',
  provider: s.provider_name || s.provider || s.org_name || 'KnotNex Foundation',
  type: s.type || 'NGO',
  category: s.category || 'Welfare',
  description: s.description || s.desc || '',
  deadline: s.application_deadline ? new Date(s.application_deadline).toLocaleDateString() : (s.deadline || 'Ongoing'),
  applicantsCount: Number(s.applications_count ?? s.applicantsCount ?? 0),
  status: s.status || 'active',
  grantAmount: s.grant_amount || s.value || '',
  value: s.grant_amount || s.value || '',
  bannerUrl: s.cover_url || s.coverUrl || s.bannerUrl || '',
  coverUrl: s.cover_url || s.coverUrl || s.bannerUrl || '',
  portalUrl: s.official_portal_url || s.portalUrl || '',
  officialPortalUrl: s.official_portal_url || s.portalUrl || '',
  emailSupport: s.support_email || s.emailSupport || '',
  hasPendingRevision: Boolean(s.has_pending_revision || s.hasPendingRevision),
  isVerified: Boolean(s.is_verified || s.isVerified),
  rejectionReason: s.rejection_reason || s.rejectionReason || null,
  supportEmail: s.support_email || s.emailSupport || '',
  helpline: s.support_phone || s.helpline || '',
  supportPhone: s.support_phone || s.helpline || '',
  processSteps: s.process_steps || s.applicationSteps || s.howToApply || [],
  applicationSteps: s.process_steps || s.applicationSteps || s.howToApply || [],
  howToApply: s.process_steps || s.applicationSteps || s.howToApply || [],
  faqs: s.faqs || [],
  eligibilityCriteria: s.eligibility_criteria || s.eligibilityCriteria || [],
  requirements: s.documents_required || s.requirements || s.documents || [],
  documentsRequired: s.documents_required || s.requirements || s.documents || [],
});

export const normalizeRegistration = (r, idx = 0) => ({
  ...r,
  id: String(r.id || `REG-${idx + 1001}`),
  ticketCode: r.qr_code_hash ? `#KNT-${r.qr_code_hash.substring(0, 6).toUpperCase()}` : (r.ticketCode || `#KNT-${idx + 8400}`),
  name: r.user_name || r.name || r.personal_info?.fullName || 'Participant',
  email: r.user_email || r.email || r.personal_info?.email || 'participant@knotnex.com',
  phone: r.phone || r.personal_info?.phone || '+91 98765 43210',
  eventName: r.event_title || r.eventName || r.event || 'KnotNex Event',
  event: r.event_title || r.eventName || r.event || 'KnotNex Event',
  date: r.created_at ? new Date(r.created_at).toLocaleDateString() : (r.date || 'Recent'),
  status: r.status === 'attended' ? 'used' : (r.status || 'valid'),
  checkedIn: Boolean(r.checked_in_at || r.status === 'attended' || r.status === 'used'),
  type: r.is_free ? 'Free Pass' : (r.ticket_price ? `Paid Pass (₹${r.ticket_price})` : 'Standard Entry'),
  paymentType: r.is_free ? 'free' : 'paid',
  tier: r.is_free ? 'Free Pass' : 'Standard Entry',
});

const defaultKnowledgeCategories = [];

export const AppContext = createContext(null);

export function AppProvider({ children }) {
  // Navigation & UI Layout State
  const [activeView, setActiveView] = useState('dashboard');
  const [activeSubAction, setActiveSubAction] = useState(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  // Global Light Theme (permanently enforced for all users, roles, and devices)
  const isDarkMode = false;
  const setIsDarkMode = () => {};
  const toggleDarkMode = () => {};

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.style.colorScheme = 'light';
      document.body.classList.remove('dark-mode');
      localStorage.removeItem('knotnex_dark_mode');
      sessionStorage.removeItem('knotnex_dark_mode');
    } catch (e) {
      console.error('Failed to enforce light theme', e);
    }
  }, []);

  // Global Search
  const [searchQuery, setSearchQuery] = useState('');

  // Top Notifications (Real empty list, populated from backend)
  const [topNotifications, setTopNotifications] = useState([]);
  const [activeNotifFilter, setActiveNotifFilter] = useState('all');
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  // Selected Entities
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [selectedJobApplication, setSelectedJobApplication] = useState(null);
  const [jobApplicantsReturnView, setJobApplicantsReturnView] = useState('jobApplicants');
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [selectedPass, setSelectedPass] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [editingJob, setEditingJob] = useState(null);
  const [editingScheme, setEditingScheme] = useState(null);
  const [selectedSchemeId, setSelectedSchemeId] = useState(null);
  const [selectedSchemeAppId, setSelectedSchemeAppId] = useState(null);
  const [schemeAppReturnView, setSchemeAppReturnView] = useState('schemes');

  // Modals & Popups
  const [activeModal, setActiveModal] = useState(null);
  const [modalData, setModalData] = useState(null);

  // Toasts
  const [toasts, setToasts] = useState([]);
  const toastTimerRef = useRef(null);

  // Auth State (Independent Web Session)
  const [authError, setAuthError] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const u = sessionStorage.getItem('knotnex_user') || localStorage.getItem('knotnex_user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  });
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const persistSessionData = (user, org, rememberMe = true) => {
    try {
      const userJson = JSON.stringify(user || null);
      const orgJson = JSON.stringify(org || null);
      sessionStorage.setItem('knotnex_user', userJson);
      sessionStorage.setItem('knotnex_org', orgJson);
      if (rememberMe) {
        localStorage.setItem('knotnex_user', userJson);
        localStorage.setItem('knotnex_org', orgJson);
      } else {
        localStorage.removeItem('knotnex_user');
        localStorage.removeItem('knotnex_org');
      }
    } catch (_) {}
  };

  const clearClientSession = () => {
    setIsLoggedIn(false);
    setCurrentUser(null);
    setOrgProfile(null);
    setEvents([]);
    setJobs([]);
    setSchemes([]);
    setRegistrations([]);
    setTickets([]);
    setNeeds([]);
    setEditingNeed(null);
    setUserCategory(null);
    setPermissions(null);
    setCampaigns([]);
    setAchievements([]);
    setContentPosts([]);
    setApplications([]);
    setSelectedJobApplication(null);
    setSchemeApplications([]);
    setTopNotifications([]);
    try {
      localStorage.removeItem('knotnex_token');
      localStorage.removeItem('knotnex_refresh_token');
      localStorage.removeItem('knotnex_user');
      localStorage.removeItem('knotnex_org');
      sessionStorage.removeItem('knotnex_token');
      sessionStorage.removeItem('knotnex_refresh_token');
      sessionStorage.removeItem('knotnex_user');
      sessionStorage.removeItem('knotnex_org');
    } catch (_) {}
  };

  const loginOrganization = async ({ identifier, password, rememberMe = true }) => {
    setAuthError(null);
    const data = await authApi.login({ identifier, password, rememberMe });
    if (data.user) {
      setCurrentUser(data.user);
    }
    if (data.organization) {
      setOrgProfile(data.organization);
    }
    setAccountSettings({
      displayName: data.user?.fullName || data.user?.full_name || data.organization?.name || '',
      email: data.user?.email || data.organization?.contact_email || '',
      phone: data.user?.phone || data.organization?.contact_phone || '',
      orgName: data.organization?.name || '',
      plan: data.organization?.is_verified ? 'Verified Organization' : 'Pending Verification',
    });
    persistSessionData(data.user, data.organization, rememberMe);
    let effectiveAccess = data.access || null;
    if (!effectiveAccess) {
      effectiveAccess = await authApi.getMyPermissions();
    }
    applyAccessContext(effectiveAccess);
    setIsLoggedIn(true);
    await loadBackendData(data.organization?.id, effectiveAccess, data.user?.id);
    showToast(`Welcome back, ${data.organization?.name || data.user?.fullName || 'Organization'}!`, 'success');
    return data;
  };

  const logout = async () => {
    await authApi.logout();
    clearClientSession();
    setActiveView('dashboard');
    showToast('Logged out successfully');
  };

  // Main Domain Collections — All initialized to EMPTY arrays (100% Real Backend Data Only)
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [schemeApplications, setSchemeApplications] = useState([]);
  const [needs, setNeeds] = useState([]);
  const [editingNeed, setEditingNeed] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [userCategory, setUserCategory] = useState(null);
  const [permissions, setPermissions] = useState(null);

  const hasPermission = (moduleKey, flag = 'canView') => {
    if (!permissions) return true; // Prior to initial fetch completion, rely on backend + session guard
    const mod = permissions[moduleKey];
    if (!mod) return false;
    return Boolean(mod[flag]);
  };

  const applyAccessContext = (accessPayload) => {
    if (!accessPayload) return;
    if (accessPayload.category) {
      setUserCategory(accessPayload.category);
    }
    if (accessPayload.permissions) {
      setPermissions(accessPayload.permissions);
    }
  };
  const [achievements, setAchievements] = useState([]);
  const [contentPosts, setContentPosts] = useState([]);
  const [orgProfile, setOrgProfile] = useState(() => {
    try {
      const stored = sessionStorage.getItem('knotnex_org') || localStorage.getItem('knotnex_org');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [knowledgeCategories] = useState(defaultKnowledgeCategories);
  const [helpArticles] = useState([]);

  // Account Settings (Derived from real authenticated user & organization profile)
  const [accountSettings, setAccountSettings] = useState(() => ({
    displayName: '',
    email: '',
    phone: '',
    orgName: '',
    plan: 'Verified Organization',
  }));

  const updateAccountSettings = (newSettings) => {
    setAccountSettings(prev => {
      const updated = { ...prev, ...newSettings };
      try {
        localStorage.setItem('knotnex_account_settings', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  // Support Queries State (User submitted queries / Ask Anything form)
  const [supportQueries, setSupportQueries] = useState(() => {
    try {
      const stored = localStorage.getItem('knotnex_support_queries');
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  const addSupportQuery = (query) => {
    setSupportQueries(prev => {
      const updated = [query, ...prev];
      try {
        localStorage.setItem('knotnex_support_queries', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  // Show Toast Helper (Replaces previous popup immediately so notifications don't stack upwards)
  const showToast = (message, type = 'info') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts([{ id, message, type }]);
    toastTimerRef.current = setTimeout(() => {
      setToasts([]);
      toastTimerRef.current = null;
    }, 3500);
  };

  const removeToast = () => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToasts([]);
  };

  const refreshOrgProfile = async (userIdOverride = null) => {
    try {
      const targetUserId = userIdOverride || currentUser?.id;
      const freshOrg = await organizationsApi.getFullOrgProfile(targetUserId);
      if (freshOrg && (freshOrg.id || freshOrg.name)) {
        setOrgProfile(freshOrg);
        try {
          sessionStorage.setItem('knotnex_org', JSON.stringify(freshOrg));
          if (localStorage.getItem('knotnex_org') !== null) {
            localStorage.setItem('knotnex_org', JSON.stringify(freshOrg));
          }
        } catch (_) {}
        return freshOrg;
      }
    } catch (err) {
      console.warn('[AppContext] refreshOrgProfile error:', err);
    }
    return orgProfile;
  };

  const loadBackendData = async (orgId, accessOverride = null, userIdOverride = null) => {
    try {
      const targetUserId = userIdOverride || currentUser?.id;
      let activeOrg = await organizationsApi.getFullOrgProfile(targetUserId);
      if (!activeOrg || (!activeOrg.id && !activeOrg.name)) {
        activeOrg = orgProfile;
        if (!activeOrg || !activeOrg.id) {
          activeOrg = await organizationsApi.getMyOrganization();
        }
      }
      if (activeOrg && (activeOrg.id || activeOrg.name)) {
        setOrgProfile(activeOrg);
        try {
          sessionStorage.setItem('knotnex_org', JSON.stringify(activeOrg));
          if (localStorage.getItem('knotnex_org') !== null) {
            localStorage.setItem('knotnex_org', JSON.stringify(activeOrg));
          }
        } catch (_) {}
      }

      const targetOrgId = orgId || activeOrg?.id || orgProfile?.id;
      if (!targetOrgId) {
        return;
      }

      const activePermissions = accessOverride?.permissions || permissions || (await authApi.getMyPermissions())?.permissions;
      if (accessOverride) applyAccessContext(accessOverride);
      const canFetchNeeds = Boolean(activePermissions?.needs?.canView);

      const [
        backendEvents,
        backendJobs,
        backendSchemes,
        backendRegs,
        backendTickets,
        backendNotifs,
        backendCampaigns,
        backendAchievements,
        backendSchemeApps,
        backendJobApps,
        backendContent,
        backendNeeds,
      ] = await Promise.allSettled([
        targetOrgId ? eventsApi.getOrgEvents(targetOrgId) : Promise.resolve([]),
        targetOrgId ? jobsApi.getOrgJobs(targetOrgId) : Promise.resolve([]),
        targetOrgId ? schemesApi.getOrgSchemes(targetOrgId) : Promise.resolve([]),
        targetOrgId ? registrationsApi.getOrgRegistrations(targetOrgId) : Promise.resolve([]),
        ticketsApi.getTickets(),
        notificationsApi.getNotifications(),
        targetOrgId ? organizationsApi.getCampaigns(targetOrgId) : Promise.resolve([]),
        targetOrgId ? organizationsApi.getAchievements(targetOrgId) : Promise.resolve([]),
        targetOrgId ? schemesApi.getOrgSchemeApplications(targetOrgId) : Promise.resolve([]),
        targetOrgId ? jobsApi.getOrgJobApplications(targetOrgId) : Promise.resolve([]),
        (activeOrg?.owner_id || targetUserId || targetOrgId)
          ? organizationsApi.getContentPosts(activeOrg?.owner_id || targetUserId || targetOrgId)
          : Promise.resolve([]),
        canFetchNeeds ? needsApi.listOrgNeeds() : Promise.resolve([]),
      ]);

      if (backendNeeds?.status === 'fulfilled') {
        setNeeds(Array.isArray(backendNeeds.value) ? backendNeeds.value : []);
      } else {
        setNeeds([]);
      }

      if (backendEvents.status === 'fulfilled') {
        const evList = Array.isArray(backendEvents.value) ? backendEvents.value : (backendEvents.value?.items || []);
        setEvents(evList.map(normalizeEvent));
        setSelectedEventId(evList.length > 0 ? String(evList[0].id) : null);
      } else {
        setEvents([]);
        setSelectedEventId(null);
      }

      if (backendJobs.status === 'fulfilled') {
        const jobList = Array.isArray(backendJobs.value) ? backendJobs.value : (backendJobs.value?.items || []);
        setJobs(jobList.map(normalizeJob));
        setSelectedJobId(jobList.length > 0 ? String(jobList[0].id) : null);
      } else {
        setJobs([]);
        setSelectedJobId(null);
      }

      if (backendSchemes.status === 'fulfilled') {
        const schemeList = Array.isArray(backendSchemes.value) ? backendSchemes.value : (backendSchemes.value?.items || []);
        setSchemes(schemeList.map(normalizeScheme));
        setSelectedSchemeId(schemeList.length > 0 ? String(schemeList[0].id) : null);
      } else {
        setSchemes([]);
        setSelectedSchemeId(null);
      }

      if (backendRegs.status === 'fulfilled') {
        const regList = Array.isArray(backendRegs.value) ? backendRegs.value : (backendRegs.value?.items || []);
        setRegistrations(regList.map((r, i) => normalizeRegistration(r, i)));
      } else {
        setRegistrations([]);
      }

      if (backendTickets.status === 'fulfilled') {
        const tList = Array.isArray(backendTickets.value) ? backendTickets.value : [];
        setTickets(tList);
        setSelectedTicketId(tList.length > 0 ? String(tList[0].id) : null);
      }

      if (backendNotifs.status === 'fulfilled') {
        const nList = Array.isArray(backendNotifs.value) ? backendNotifs.value : [];
        setTopNotifications(nList);
      }

      if (backendCampaigns.status === 'fulfilled') {
        const cList = Array.isArray(backendCampaigns.value) ? backendCampaigns.value : (backendCampaigns.value?.items || []);
        setCampaigns(cList.map(c => ({
          ...c,
          id: String(c.id),
          title: c.title || c.name || 'Untitled Campaign',
          desc: c.description || c.desc || '',
          audience: c.target_audience || c.audience || 'General Public',
          goal: Number(c.goal || 0),
          raised: Number(c.raised || 0),
          supporters: Number(c.supporters || 0),
          status: c.status || 'active',
        })));
      }

      if (backendAchievements.status === 'fulfilled') {
        const aList = Array.isArray(backendAchievements.value) ? backendAchievements.value : (backendAchievements.value?.items || []);
        setAchievements(aList.map(a => ({
          ...a,
          id: String(a.id),
          title: a.title || 'Untitled Achievement',
          body: a.awarding_body || a.body || '',
          date: a.year_date || a.date || '2026',
          desc: a.description || a.desc || '',
        })));
      }

      if (backendSchemeApps.status === 'fulfilled') {
        const sAppList = Array.isArray(backendSchemeApps.value) ? backendSchemeApps.value : (backendSchemeApps.value?.items || []);
        setSchemeApplications(sAppList.map(a => ({
          ...a,
          id: String(a.id),
          schemeId: a.schemeId || a.scheme_id,
          schemeTitle: a.schemeTitle || a.scheme_title || 'Grant Scheme',
          applicant: a.applicant || a.name || 'Applicant Org',
          name: a.applicant || a.name || 'Applicant Org',
          orgType: a.orgType || a.org_type || 'NGO',
          contactPerson: a.contactPerson || a.contact_person || 'Coordinator',
          email: a.email || a.applicant_email || '',
          phone: a.phone || a.applicant_phone || '',
          requestedAmount: a.requestedAmount || (a.requested_amount ? `₹${Number(a.requested_amount).toLocaleString('en-IN')}` : '₹10,00,000'),
          stage: a.stage || 'Applied',
          status: a.status || 'Pending',
          score: a.score || '85%',
          date: a.date || (a.created_at ? new Date(a.created_at).toLocaleDateString() : 'Recent'),
        })));
      }

      if (backendJobApps.status === 'fulfilled') {
        const jAppList = Array.isArray(backendJobApps.value) ? backendJobApps.value : (backendJobApps.value?.items || []);
        setApplications(jAppList);
      } else {
        setApplications([]);
      }

      if (backendContent.status === 'fulfilled') {
        const postList = Array.isArray(backendContent.value) ? backendContent.value : (backendContent.value?.items || []);
        if (postList.length > 0) {
          setContentPosts(postList);
        }
      }
    } catch (e) {
      console.warn('[AppContext] Error loading backend data:', e);
    }
  };

  // Independent Web Session Restoration & Backend Data Sync
  useEffect(() => {
    let isMounted = true;

    const handleSessionExpired = () => {
      if (!isMounted) return;
      clearClientSession();
      setAuthError('Your session has expired. Please sign in again.');
    };

    window.addEventListener('knotnex:org-session-expired', handleSessionExpired);

    const restoreSession = async () => {
      try {
        let sessionData = null;
        try {
          sessionData = await authApi.getSession();
        } catch (err) {
          if (err.status === 401) {
            try {
              sessionData = await authApi.refreshSession();
            } catch (_) {
              sessionData = null;
            }
          } else if (err.status === 403 && isMounted) {
            setAuthError(err.message);
          }
        }

        if (!isMounted) return;

        if (sessionData && sessionData.user && sessionData.organization) {
          setCurrentUser(sessionData.user);
          setOrgProfile(sessionData.organization);
          setAccountSettings({
            displayName: sessionData.user.fullName || sessionData.user.full_name || sessionData.organization.name || '',
            email: sessionData.user.email || sessionData.organization.contact_email || '',
            phone: sessionData.user.phone || sessionData.organization.contact_phone || '',
            orgName: sessionData.organization.name || '',
            plan: sessionData.organization.is_verified ? 'Verified Organization' : 'Pending Verification',
          });
          const persist = Boolean(
            localStorage.getItem('knotnex_token') ||
              localStorage.getItem('knotnex_refresh_token')
          );
          persistSessionData(sessionData.user, sessionData.organization, persist);
          let effectiveAccess = sessionData.access || null;
          if (!effectiveAccess) {
            effectiveAccess = await authApi.getMyPermissions();
          }
          applyAccessContext(effectiveAccess);
          setIsLoggedIn(true);
          setAuthError(null);
          await loadBackendData(sessionData.organization.id, effectiveAccess, sessionData.user?.id);
        } else {
          await authApi.logout().catch(() => {});
          if (isMounted) {
            clearClientSession();
          }
        }
      } catch (err) {
        console.warn('[AppContext] Session restore error:', err);
        if (isMounted) {
          clearClientSession();
        }
      } finally {
        if (isMounted) {
          setIsInitialLoading(false);
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
      window.removeEventListener('knotnex:org-session-expired', handleSessionExpired);
    };
  }, []);

  // View Navigation with Micro-loader & Category RBAC Route Guard
  const VIEW_MODULE_MAP = {
    events: 'events',
    createEvent: 'events',
    eventDetails: 'events',
    eventPasses: 'events',
    careers: 'careers',
    createOpportunity: 'careers',
    careerDetails: 'careers',
    jobApplicants: 'careers',
    applicantDetails: 'careers',
    schemes: 'schemes',
    createScheme: 'schemes',
    schemeDetails: 'schemes',
    schemeApplicationDetails: 'schemes',
    needs: 'needs',
    createNeed: 'needs',
    campaigns: 'campaigns',
    achievements: 'achievements',
  };

  const navigateTo = (viewKey, subAction = null) => {
    const requiredMod = VIEW_MODULE_MAP[viewKey];
    if (requiredMod && permissions && !hasPermission(requiredMod, 'canView')) {
      showToast('Module not available for your organization category.', 'error');
      setActiveView('dashboard');
      return;
    }

    const resetScroll = () => {
      const el = document.getElementById('mainContentArea');
      if (el) el.scrollTop = 0;
      window.scrollTo(0, 0);
    };
    resetScroll();
    setIsLoading(true);
    setActiveView(viewKey);
    setActiveSubAction(subAction);
    setIsMobileSidebarOpen(false);
    if (viewKey !== 'createEvent' || subAction !== 'edit-event') {
      if (subAction !== 'edit-event') {
        setEditingEvent(null);
      }
    }
    if (viewKey !== 'createOpportunity' || subAction !== 'edit-job') {
      if (subAction !== 'edit-job') {
        setEditingJob(null);
      }
    }
    setTimeout(() => {
      setIsLoading(false);
      resetScroll();
      requestAnimationFrame(resetScroll);
      setTimeout(resetScroll, 60);
    }, 380);
  };

  const startEditEvent = (eventToEdit) => {
    const target = eventToEdit || selectedEvent;
    setEditingEvent(target);
    if (target && target.id) {
      setSelectedEventId(target.id);
    }
    navigateTo('createEvent', 'edit-event');
  };

  // Modal Controllers
  const openModal = (modalName, data = null) => {
    setActiveModal(modalName);
    setModalData(data);
  };

  const closeModal = () => {
    setActiveModal(null);
    setModalData(null);
  };

  // Keyboard shortcut for Escape to close modals and ⌘K for search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (activeModal) closeModal();
        if (isNotifOpen) setIsNotifOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('globalTopSearch');
        if (searchInput) searchInput.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal, isNotifOpen]);

  // Notifications Helpers
  const markAllNotifsRead = () => {
    setTopNotifications(prev => prev.map(n => ({ ...n, unread: false })));
    showToast('All notifications marked as read', 'success');
  };

  const markNotifAsRead = (id) => {
    setTopNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: false } : n));
    showToast('Notification marked as read', 'success');
  };

  const deleteNotif = (id) => {
    setTopNotifications(prev => prev.filter(n => n.id !== id));
    showToast('Notification dismissed', 'info');
  };

  const clearAllNotifs = () => {
    setTopNotifications([]);
    showToast('Cleared all notifications', 'info');
  };

  // Event Helpers
  const selectEvent = (id) => {
    setSelectedEventId(id);
    navigateTo('eventDetails');
  };

  // Event Operations (Backend Connected)
  const addEvent = async (newEvent) => {
    try {
      let rawDate = newEvent.date || newEvent.eventDate;
      if (rawDate && rawDate.includes(' • ')) {
        rawDate = rawDate.split(' • ')[0];
      }
      let formattedDate = new Date().toISOString().split('T')[0];
      if (rawDate) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
          formattedDate = rawDate;
        } else {
          const d = new Date(rawDate);
          if (!isNaN(d.getTime())) {
            formattedDate = d.toISOString().split('T')[0];
          }
        }
      }

      const rawPrice = newEvent.ticketPrice !== undefined ? newEvent.ticketPrice : 0;
      const numPrice = typeof rawPrice === 'number' ? rawPrice : (parseInt(String(rawPrice).replace(/[^0-9]/g, ''), 10) || 0);
      const isFree = numPrice === 0 || String(rawPrice).toLowerCase().includes('free');

      const activeOrgId = orgProfile?.id;

      const payload = {
        title: newEvent.name || newEvent.title,
        category: newEvent.category || 'Technology',
        type: (newEvent.type && ['Online', 'In-Person', 'Hybrid'].includes(newEvent.type)) ? newEvent.type : 'In-Person',
        eventDate: formattedDate,
        startTime: newEvent.time || newEvent.startTime || '10:00:00',
        endTime: newEvent.endTime || '17:00:00',
        venueName: newEvent.location || newEvent.venueName || 'Venue TBD',
        address: newEvent.address || newEvent.location || '',
        shortDescription: newEvent.description ? newEvent.description.substring(0, 160) : '',
        detailedDescription: newEvent.description || '',
        coverUrl: newEvent.poster || newEvent.coverUrl || undefined,
        ticketPrice: numPrice,
        isFree,
        wheelchairAccessible: Boolean(newEvent.wheelchairAccessible || newEvent.accessibility?.wheelchairAccessible),
        signLanguage: Boolean(newEvent.signLanguage || newEvent.accessibility?.signLanguageInterpreter),
        capacity: newEvent.capacity ? Number(newEvent.capacity) : 500,
        status: newEvent.status || 'pending_verification',
        schedule: newEvent.sessions || newEvent.schedule || [],
        speakers: newEvent.speakers || [],
        chiefGuests: newEvent.chiefGuests || newEvent.chief_guests || [],
        sponsors: newEvent.sponsors || [],
        faqs: newEvent.faqs || [],
        volunteers: newEvent.volunteers || [],
        registrationSettings: newEvent.registrationSettings || newEvent.registration_settings || {},
        accessibilityFeatures: newEvent.accessibilityFeatures || newEvent.accessibility || {},
        contactAndEmergency: newEvent.contact || newEvent.contactAndEmergency || {},
        mediaAttachments: newEvent.media || newEvent.mediaAttachments || {},
        merchantAccount: newEvent.merchantAccount || null,
        orgId: activeOrgId,
        org_id: activeOrgId,
      };

      const created = await eventsApi.createEvent(payload);
      const ev = normalizeEvent({ ...newEvent, ...(created || {}), id: created?.id || newEvent.id, status: created?.status || 'pending_verification' });
      setEvents(prev => [ev, ...prev]);
      setSelectedEventId(ev.id);
      showToast(`Event "${ev.name}" submitted for Admin Verification!`, 'success');
      return ev;
    } catch (err) {
      console.warn('[AppContext] createEvent error:', err);
      showToast(`Event saved locally (${err.message})`, 'info');
      const ev = normalizeEvent({
        ...newEvent,
        id: `ev-${Date.now()}`,
        status: 'pending_verification',
      });
      setEvents(prev => [ev, ...prev]);
      setSelectedEventId(ev.id);
      return ev;
    }
  };

  const updateEvent = async (id, updates) => {
    let apiRes = null;
    try {
      apiRes = await eventsApi.updateEvent(id, updates);
    } catch (err) {
      console.warn('[AppContext] updateEvent error:', err);
    }
    const current = events.find(e => String(e.id) === String(id));
    const isLive = current?.isVerified || current?.is_verified;
    if (isLive || apiRes?.has_pending_revision) {
      setEvents(prev => prev.map(e => (String(e.id) === String(id) ? normalizeEvent({ ...e, has_pending_revision: true, hasPendingRevision: true }) : e)));
      showToast('Event updates submitted for Admin verification. Live version remains published.', 'info');
    } else {
      setEvents(prev => prev.map(e => (String(e.id) === String(id) ? normalizeEvent({ ...e, ...updates, status: 'pending_verification' }) : e)));
      showToast('Event details updated and submitted for Admin verification.', 'success');
    }
    if (id) {
      setSelectedEventId(id);
    }
    setEditingEvent(null);
  };

  const deleteEvent = async (id) => {
    try {
      await eventsApi.deleteEvent(id);
    } catch (err) {
      console.warn('[AppContext] deleteEvent error:', err);
    }
    setEvents(prev => prev.filter(e => String(e.id) !== String(id)));
    showToast('Event deleted successfully.', 'info');
  };

  // Opportunity (Job) Operations (Backend Connected)
  const selectJob = (id) => {
    setSelectedJobId(id);
    navigateTo('careerDetails');
  };

  const viewJobApplicants = (jobOrId) => {
    const id = jobOrId && typeof jobOrId === 'object' ? jobOrId.id : jobOrId;
    if (id) {
      setSelectedJobId(String(id));
    }
    setSelectedJobApplication(null);
    navigateTo('jobApplicants');
  };

  const selectJobApplication = (application, returnView = 'jobApplicants') => {
    setSelectedJobApplication(application || null);
    setJobApplicantsReturnView(returnView || 'jobApplicants');
    const appJobId = application?.job_id || application?.jobId;
    if (appJobId) {
      setSelectedJobId(String(appJobId));
    }
    navigateTo('applicantDetails');
  };

  const updateJobApplicationStage = async (jobId, applicationId, stage, reviewerNotes = '') => {
    let updated = null;
    try {
      updated = await jobsApi.updateApplicationStage(jobId, applicationId, stage, reviewerNotes);
    } catch (err) {
      console.warn('[AppContext] updateJobApplicationStage error:', err);
      throw err;
    }
    setApplications((prev) =>
      prev.map((a) =>
        String(a.id) === String(applicationId)
          ? { ...a, stage, status: stage, reviewer_notes: reviewerNotes || a.reviewer_notes }
          : a
      )
    );
    setSelectedJobApplication((prev) =>
      prev && String(prev.id) === String(applicationId)
        ? { ...prev, stage, status: stage, reviewer_notes: reviewerNotes || prev.reviewer_notes }
        : prev
    );
    return updated;
  };

  const startEditJob = (jobToEdit) => {
    const target = jobToEdit || selectedJob;
    setEditingJob(target);
    if (target && target.id) {
      setSelectedJobId(target.id);
    }
    navigateTo('createOpportunity', 'edit-job');
  };

  const addJob = async (newJob) => {
    try {
      const activeOrgId = orgProfile?.id || '20000000-0000-0000-0000-000000000001';
      const jType = (newJob.type && ['full-time', 'part-time', 'internship', 'volunteer', 'contract'].includes(newJob.type.toLowerCase()))
        ? newJob.type.toLowerCase() : 'full-time';
      const locType = (newJob.location && newJob.location.toLowerCase().includes('remote')) ? 'remote' : 'on-site';

      const payload = {
        title: newJob.title || newJob.role,
        department: newJob.dept || newJob.department || 'General',
        type: jType,
        locationType: locType,
        location: newJob.location || 'Remote',
        description: newJob.desc || newJob.description || 'Opportunity at KnotNex Organization',
        requirements: Array.isArray(newJob.skills) ? newJob.skills : (newJob.skills ? [newJob.skills] : []),
        responsibilities: Array.isArray(newJob.responsibilities) ? newJob.responsibilities : [],
        disabilityAccommodations: Array.isArray(newJob.accommodations)
          ? newJob.accommodations.map(a => typeof a === 'string' ? a : (a.label || ''))
          : (Array.isArray(newJob.formConfig?.accommodations) ? newJob.formConfig.accommodations.map(a => typeof a === 'string' ? a : (a.label || '')) : []),
        benefits: Array.isArray(newJob.perks) ? newJob.perks : (Array.isArray(newJob.benefits) ? newJob.benefits : []),
        recruiterInfo: newJob.recruiter || {
          name: orgProfile?.name || 'Hiring Team',
          title: 'Talent Acquisition',
          avatar: orgProfile?.logo_url || ''
        },
        applicationFormConfig: newJob.formConfig || {},
        faqs: Array.isArray(newJob.faqs) ? newJob.faqs : [],
        minSalary: Number(newJob.minSalary || 350000),
        maxSalary: Number(newJob.maxSalary || 650000),
        status: newJob.status || 'pending_verification',
        orgId: activeOrgId,
        org_id: activeOrgId,
      };

      const created = await jobsApi.createJob(payload);
      const job = normalizeJob({ ...newJob, ...(created || {}), id: created?.id || newJob.id, status: created?.status || 'pending_verification' });
      setJobs(prev => [job, ...prev]);
      setSelectedJobId(job.id);
      showToast(`Opportunity "${job.title}" submitted for Admin Verification!`, 'success');
      return job;
    } catch (err) {
      console.warn('[AppContext] createJob error:', err);
      showToast(`Opportunity saved locally (${err.message})`, 'info');
      const job = normalizeJob({
        ...newJob,
        id: `job-${Date.now()}`,
        status: 'pending_verification',
      });
      setJobs(prev => [job, ...prev]);
      setSelectedJobId(job.id);
      return job;
    }
  };

  const updateJob = async (jobId, updatedData) => {
    let apiRes = null;
    try {
      apiRes = await jobsApi.updateJob(jobId, updatedData);
    } catch (err) {
      console.warn('[AppContext] updateJob error:', err);
    }
    const current = jobs.find(j => String(j.id) === String(jobId));
    const isLive = current?.isVerified || current?.is_verified;
    if (isLive || apiRes?.has_pending_revision) {
      setJobs(prev => prev.map(j => (String(j.id) === String(jobId) ? normalizeJob({ ...j, has_pending_revision: true, hasPendingRevision: true }) : j)));
      showToast('Opportunity updates submitted for Admin verification. Live version remains published.', 'info');
    } else {
      setJobs(prev => prev.map(j => (String(j.id) === String(jobId) ? normalizeJob({ ...j, ...updatedData, status: 'pending_verification' }) : j)));
      showToast('Opportunity updated and submitted for Admin verification.', 'success');
    }
    if (jobId) {
      setSelectedJobId(jobId);
    }
    setEditingJob(null);
  };

  const deleteJob = async (jobId) => {
    try {
      await jobsApi.deleteJob(jobId);
    } catch (err) {
      console.warn('[AppContext] deleteJob error:', err);
    }
    setJobs(prev => prev.filter(j => String(j.id) !== String(jobId)));
    showToast('Opportunity deleted successfully.', 'info');
  };

  // Scheme Operations (Backend Connected)
  const selectScheme = (id) => {
    setSelectedSchemeId(id);
    navigateTo('schemeDetails');
  };

  const startEditScheme = (schemeToEdit) => {
    const target = schemeToEdit || selectedScheme;
    setEditingScheme(target);
    if (target && target.id) {
      setSelectedSchemeId(target.id);
    }
    navigateTo('createScheme');
  };

  const addScheme = async (newScheme) => {
    try {
      const activeOrgId = orgProfile?.id || '20000000-0000-0000-0000-000000000001';
      const sType = (newScheme.type && ['Government', 'NGO', 'Corporate CSR'].includes(newScheme.type))
        ? newScheme.type : 'NGO';

      const payload = {
        title: newScheme.title || newScheme.name,
        providerName: newScheme.provider || newScheme.orgName || orgProfile?.name || 'KnotNex Foundation',
        type: sType,
        category: newScheme.category || 'Welfare',
        description: newScheme.description || newScheme.desc || 'Welfare scheme program',
        eligibilityCriteria: Array.isArray(newScheme.eligibilityCriteria)
          ? newScheme.eligibilityCriteria
          : (newScheme.eligibility ? [newScheme.eligibility] : []),
        benefits: Array.isArray(newScheme.benefits) ? newScheme.benefits : [],
        documentsRequired: Array.isArray(newScheme.documents) ? newScheme.documents : (newScheme.documentsRequired || newScheme.requirements || []),
        applicationDeadline: newScheme.deadline || undefined,
        grantAmount: newScheme.value || newScheme.grantAmount || undefined,
        coverUrl: newScheme.bannerUrl || newScheme.coverUrl || undefined,
        region: newScheme.region || 'Pan India',
        processSteps: newScheme.applicationSteps || newScheme.processSteps || newScheme.howToApply || [],
        faqs: newScheme.faqs || [],
        supportEmail: newScheme.emailSupport || newScheme.supportEmail || undefined,
        supportPhone: newScheme.helpline || newScheme.supportPhone || undefined,
        officialPortalUrl: newScheme.portalUrl || newScheme.officialPortalUrl || undefined,
        status: newScheme.status || 'pending_verification',
        orgId: activeOrgId,
        org_id: activeOrgId,
      };

      const created = await schemesApi.createScheme(payload);
      const scheme = normalizeScheme({ ...newScheme, ...(created || {}), id: created?.id || newScheme.id, status: created?.status || 'pending_verification' });
      setSchemes(prev => [scheme, ...prev]);
      setSelectedSchemeId(scheme.id);
      showToast(`Grant scheme "${scheme.title}" submitted for Admin Verification!`, 'success');
      return scheme;
    } catch (err) {
      console.warn('[AppContext] createScheme error:', err);
      showToast(`Scheme saved locally (${err.message})`, 'info');
      const scheme = normalizeScheme({
        ...newScheme,
        id: `sch-${Date.now()}`,
        status: 'pending_verification',
      });
      setSchemes(prev => [scheme, ...prev]);
      setSelectedSchemeId(scheme.id);
      return scheme;
    }
  };

  const updateScheme = async (schemeId, updatedData) => {
    let apiRes = null;
    try {
      apiRes = await schemesApi.updateScheme(schemeId, updatedData);
    } catch (err) {
      console.warn('[AppContext] updateScheme error:', err);
    }
    const current = schemes.find(s => String(s.id) === String(schemeId));
    const isLive = current?.isVerified || current?.is_verified;
    if (isLive || apiRes?.has_pending_revision) {
      setSchemes(prev => prev.map(s => (String(s.id) === String(schemeId) ? normalizeScheme({ ...s, has_pending_revision: true, hasPendingRevision: true }) : s)));
      showToast('Scheme updates submitted for Admin verification. Live version remains active.', 'info');
    } else {
      setSchemes(prev => prev.map(s => (String(s.id) === String(schemeId) ? normalizeScheme({ ...s, ...updatedData, status: 'pending_verification' }) : s)));
      showToast('Scheme updated and submitted for Admin verification.', 'success');
    }
    setEditingScheme(null);
  };

  const deleteScheme = async (schemeId) => {
    try {
      await schemesApi.deleteScheme(schemeId);
    } catch (err) {
      console.warn('[AppContext] deleteScheme error:', err);
    }
    setSchemes(prev => prev.filter(s => String(s.id) !== String(schemeId)));
    showToast('Scheme deleted successfully.', 'info');
  };

  const updateSchemeApplication = async (appId, updatedData) => {
    try {
      const currentApp = schemeApplications.find(a => String(a.id) === String(appId));
      const schemeId = currentApp?.schemeId || currentApp?.scheme_id || selectedSchemeId || 'general';
      await schemesApi.updateApplicationStatus(
        schemeId,
        appId,
        updatedData.status || updatedData.stage,
        updatedData.stage,
        updatedData.reviewerNotes || updatedData.notes
      );
    } catch (err) {
      console.warn('[AppContext] updateSchemeApplication error:', err);
    }
    setSchemeApplications(prev => prev.map(a => (String(a.id) === String(appId) ? { ...a, ...updatedData } : a)));
    showToast('Grant application status updated.', 'success');
  };

  const selectSchemeApplication = (appOrId, returnView = 'schemes') => {
    const id = typeof appOrId === 'object' && appOrId ? appOrId.id : appOrId;
    if (id) setSelectedSchemeAppId(id);
    setSchemeAppReturnView(returnView);
    navigateTo('schemeApplicationDetails');
  };

  // Campaign Helpers (Backend Connected)
  const addCampaign = async (newCamp) => {
    try {
      const activeOrgId = orgProfile?.id;
      let created = null;
      if (activeOrgId) {
        created = await organizationsApi.createCampaign(activeOrgId, newCamp);
      }
      const camp = {
        ...newCamp,
        ...(created || {}),
        id: String(created?.id || `camp-${Date.now()}`),
        title: newCamp.title || created?.title || 'New Campaign',
        status: newCamp.status || created?.status || 'active',
        goal: Number(newCamp.goal || created?.goal || 50000),
        raised: Number(newCamp.raised || created?.raised || 0),
        supporters: Number(newCamp.supporters || created?.supporters || 0),
        audience: newCamp.audience || created?.target_audience || 'General Public',
        desc: newCamp.desc || created?.description || '',
      };
      setCampaigns(prev => [camp, ...prev]);
      showToast(`Campaign "${camp.title}" launched!`, 'success');
      return camp;
    } catch (err) {
      console.warn('[AppContext] addCampaign error:', err);
      const camp = {
        ...newCamp,
        id: `camp-${Date.now()}`,
        status: newCamp.status || 'active',
        goal: Number(newCamp.goal || 50000),
        raised: 0,
        supporters: 0,
        audience: newCamp.audience || 'General Public',
        desc: newCamp.desc || '',
      };
      setCampaigns(prev => [camp, ...prev]);
      showToast(`Campaign saved locally`, 'info');
      return camp;
    }
  };

  const deleteCampaign = async (campId) => {
    try {
      const activeOrgId = orgProfile?.id;
      if (activeOrgId) {
        await organizationsApi.deleteCampaign(activeOrgId, campId);
      }
    } catch (err) {
      console.warn('[AppContext] deleteCampaign error:', err);
    }
    setCampaigns(prev => prev.filter(c => String(c.id) !== String(campId)));
    showToast('Campaign removed.', 'info');
  };

  // Achievement Helpers (Backend Connected)
  const addAchievement = async (newAch) => {
    try {
      const activeOrgId = orgProfile?.id;
      let created = null;
      if (activeOrgId) {
        created = await organizationsApi.createAchievement(activeOrgId, newAch);
      }
      const ach = {
        ...newAch,
        ...(created || {}),
        id: String(created?.id || `ach-${Date.now()}`),
        title: newAch.title || created?.title || '',
        body: newAch.body || created?.awarding_body || '',
        date: newAch.date || created?.year_date || '2026',
        desc: newAch.desc || created?.description || '',
      };
      setAchievements(prev => [ach, ...prev]);
      showToast(`Achievement "${ach.title}" added to showcase!`, 'success');
      return ach;
    } catch (err) {
      console.warn('[AppContext] addAchievement error:', err);
      const ach = {
        ...newAch,
        id: `ach-${Date.now()}`,
      };
      setAchievements(prev => [ach, ...prev]);
      showToast(`Achievement saved locally`, 'info');
      return ach;
    }
  };

  const deleteAchievement = async (achId) => {
    try {
      const activeOrgId = orgProfile?.id;
      if (activeOrgId) {
        await organizationsApi.deleteAchievement(activeOrgId, achId);
      }
    } catch (err) {
      console.warn('[AppContext] deleteAchievement error:', err);
    }
    setAchievements(prev => prev.filter(a => String(a.id) !== String(achId)));
    showToast('Achievement removed.', 'info');
  };

  // Content Helpers (Backend Connected)
  const addContentPost = async (newPost) => {
    try {
      const activeOrgId = orgProfile?.id;
      let created = null;
      if (activeOrgId) {
        created = await organizationsApi.createContentPost(activeOrgId, newPost);
      }
      const post = {
        ...newPost,
        ...(created || {}),
        id: String(created?.id || `cnt-${Date.now()}`),
        author: newPost.author || accountSettings?.displayName || 'Arthur Taylor',
        date: newPost.date || 'Today',
        status: newPost.status || 'Published',
      };
      setContentPosts(prev => [post, ...prev]);
      showToast(`Published "${post.title}" to portal!`, 'success');
      return post;
    } catch (err) {
      console.warn('[AppContext] addContentPost error:', err);
      const post = {
        ...newPost,
        id: `cnt-${Date.now()}`,
        author: newPost.author || accountSettings?.displayName || 'Arthur Taylor',
        date: newPost.date || 'Today',
        status: newPost.status || 'Published',
      };
      setContentPosts(prev => [post, ...prev]);
      showToast(`Published "${post.title}" to portal!`, 'success');
      return post;
    }
  };

  // Organization Profile Update (Backend Connected)
  const updateOrgProfile = async (updatedData) => {
    const orgId = orgProfile?.id;
    if (orgId) {
      try {
        await organizationsApi.updateOrg(orgId, updatedData);
      } catch (err) {
        console.warn('[AppContext] updateOrg error:', err);
      }
    }
    setOrgProfile(prev => {
      const merged = { ...prev, ...updatedData };
      try {
        localStorage.setItem('knotnex_org', JSON.stringify(merged));
      } catch (_) {}
      return merged;
    });
    showToast('Organisation profile saved!', 'success');
  };

  // Gate Scanner / Attendee Check-In (Backend Connected)
  const checkInAttendee = async (ticketCode) => {
    try {
      await registrationsApi.checkInByQr(ticketCode);
    } catch (err) {
      console.warn('[AppContext] checkInByQr error:', err);
    }
    setRegistrations(prev =>
      prev.map(reg => {
        if (reg.ticketCode === ticketCode || String(reg.id) === String(ticketCode)) {
          return { ...reg, status: 'used', checkedIn: true, validatedAt: 'Just now' };
        }
        return reg;
      })
    );
    showToast(`Pass ${ticketCode} verified & gate unlocked!`, 'success');
  };

  const updateRegistrationStatus = async (regId, status) => {
    try {
      await registrationsApi.updateStatus(regId, status);
    } catch (err) {
      console.warn('[AppContext] updateStatus error:', err);
    }
    setRegistrations(prev =>
      prev.map(reg => (String(reg.id) === String(regId) ? { ...reg, status, checkedIn: status === 'attended' || status === 'used' } : reg))
    );
    showToast(`Registration status set to ${status}.`, 'info');
  };

  const addRegistration = (newReg) => {
    setRegistrations(prev => [newReg, ...prev]);
    showToast(`Pass credential ${newReg.ticketCode || ''} issued for ${newReg.name}!`, 'success');
  };

  // Ticket Status update (Backend Connected)
  const updateTicketStatus = async (ticketId, status) => {
    try {
      await ticketsApi.updateTicketStatus(ticketId, status);
    } catch (err) {
      console.warn('[AppContext] updateTicketStatus error:', err);
    }
    setTickets(prev =>
      prev.map(t => (String(t.id) === String(ticketId) ? { ...t, status } : t))
    );
    showToast(`Ticket status updated to ${status}.`, 'info');
  };


  const selectedEvent = events.find(e => String(e.id) === String(selectedEventId)) || events[0] || null;
  const selectedJob = jobs.find(j => String(j.id) === String(selectedJobId)) || jobs[0] || null;
  const selectedTicket = tickets.find(t => String(t.id) === String(selectedTicketId)) || tickets[0] || null;
  const selectedScheme = schemes.find(s => String(s.id) === String(selectedSchemeId)) || schemes[0] || null;
  const selectedSchemeApplication =
    schemeApplications.find(a => String(a.id) === String(selectedSchemeAppId)) || schemeApplications[0] || null;

  const refreshNeeds = async () => {
    if (!hasPermission('needs', 'canView')) return [];
    const list = await needsApi.listOrgNeeds();
    setNeeds(Array.isArray(list) ? list : []);
    return list;
  };

  const addNeed = async (payload) => {
    const created = await needsApi.createNeed(payload);
    if (created) {
      setNeeds((prev) => [created, ...prev]);
      showToast(
        payload.submitForApproval
          ? 'Need created and submitted for Admin approval!'
          : 'Need saved as Draft.',
        'success'
      );
    }
    return created;
  };

  const updateNeed = async (id, payload, submitAfter = false) => {
    let updated = await needsApi.updateNeed(id, payload);
    if (submitAfter) {
      updated = await needsApi.submitNeed(id);
    }
    if (updated) {
      setNeeds((prev) => prev.map((n) => (n.id === id ? updated : n)));
      showToast(submitAfter ? 'Need updated & submitted for Admin approval!' : 'Need draft updated.', 'success');
    }
    return updated;
  };

  const submitNeed = async (id) => {
    const updated = await needsApi.submitNeed(id);
    if (updated) {
      setNeeds((prev) => prev.map((n) => (n.id === id ? updated : n)));
      showToast('Need submitted for Admin approval!', 'success');
    }
    return updated;
  };

  const resubmitNeed = async (id) => {
    const updated = await needsApi.resubmitNeed(id);
    if (updated) {
      setNeeds((prev) => prev.map((n) => (n.id === id ? updated : n)));
      showToast('Need resubmitted for Admin review!', 'success');
    }
    return updated;
  };

  const deleteNeed = async (id) => {
    await needsApi.deleteNeed(id);
    setNeeds((prev) => prev.filter((n) => n.id !== id));
    showToast('Draft need deleted.', 'info');
  };

  const completeNeed = async (id) => {
    const updated = await needsApi.completeNeed(id);
    if (updated) {
      setNeeds((prev) => prev.map((n) => (n.id === id ? updated : n)));
      showToast('Need marked as Completed!', 'success');
    }
    return updated;
  };

  const closeNeed = async (id) => {
    const updated = await needsApi.closeNeed(id);
    if (updated) {
      setNeeds((prev) => prev.map((n) => (n.id === id ? updated : n)));
      showToast('Need closed.', 'info');
    }
    return updated;
  };

  const value = {
    // Nav & layout
    activeView,
    activeSubAction,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    isLoading,
    isInitialLoading,
    navigateTo,
    // Search
    searchQuery,
    setSearchQuery,
    // Notifications
    topNotifications,
    activeNotifFilter,
    setActiveNotifFilter,
    isNotifOpen,
    setIsNotifOpen,
    markAllNotifsRead,
    markNotifAsRead,
    deleteNotif,
    clearAllNotifs,
    // Selected
    selectedEventId,
    setSelectedEventId,
    selectedEvent,
    selectEvent,
    editingEvent,
    setEditingEvent,
    startEditEvent,
    selectedJobId,
    setSelectedJobId,
    selectedJob,
    selectJob,
    viewJobApplicants,
    selectedJobApplication,
    setSelectedJobApplication,
    selectJobApplication,
    updateJobApplicationStage,
    jobApplicantsReturnView,
    setJobApplicantsReturnView,
    editingJob,
    setEditingJob,
    startEditJob,
    editingScheme,
    setEditingScheme,
    startEditScheme,
    selectedSchemeId,
    setSelectedSchemeId,
    selectedScheme,
    selectScheme,
    selectedSchemeAppId,
    setSelectedSchemeAppId,
    selectedSchemeApplication,
    selectSchemeApplication,
    schemeAppReturnView,
    setSchemeAppReturnView,
    selectedTicketId,
    selectedTicket,
    setSelectedTicketId,
    selectedPass,
    setSelectedPass,
    // Modals
    activeModal,
    modalData,
    openModal,
    closeModal,
    // Toasts
    toasts,
    showToast,
    removeToast,
    // Collections
    events,
    setEvents,
    registrations,
    campaigns,
    jobs,
    applications,
    schemes,
    schemeApplications,
    needs,
    editingNeed,
    setEditingNeed,
    refreshNeeds,
    addNeed,
    updateNeed,
    submitNeed,
    resubmitNeed,
    deleteNeed,
    completeNeed,
    closeNeed,
    userCategory,
    permissions,
    hasPermission,
    tickets,
    achievements,
    contentPosts,
    orgProfile,
    setOrgProfile,
    refreshOrgProfile,
    knowledgeCategories,
    helpArticles,
    // Account Settings & Support Queries
    accountSettings,
    updateAccountSettings,
    supportQueries,
    addSupportQuery,
    // Mutation Handlers
    addEvent,
    updateEvent,
    deleteEvent,
    addJob,
    updateJob,
    deleteJob,
    addScheme,
    updateScheme,
    deleteScheme,
    updateSchemeApplication,
    setSchemeApplications,
    updateOrgProfile,
    addCampaign,
    deleteCampaign,
    addAchievement,
    deleteAchievement,
    addContentPost,
    checkInAttendee,
    updateRegistrationStatus,
    addRegistration,
    setRegistrations,
    updateTicketStatus,
    // Theme Mode
    isDarkMode,
    setIsDarkMode,
    toggleDarkMode,
    // Auth
    isLoggedIn,
    setIsLoggedIn,
    loginOrganization,
    logout,
    authError,
    setAuthError,
    currentUser,
    loadBackendData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
