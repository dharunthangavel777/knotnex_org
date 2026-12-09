import React, { useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';

// Layout & Common Components
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import MobileBottomNav from './components/layout/MobileBottomNav';
import ToastContainer from './components/common/ToastContainer';
import ModalManager from './components/modals/ModalManager';
import ErrorBoundary from './components/common/ErrorBoundary';
import { ViewSkeleton, SidebarSkeleton, HeaderSkeleton } from './components/skeletons';
import OrgLoginScreen from './components/common/OrgLoginScreen';

// Views
import DashboardView from './views/DashboardView';
import EventsView from './views/EventsView';
import CreateEventView from './views/CreateEventView';
import EventDetailsView from './views/EventDetailsView';
import EventPassesView from './views/EventPassesView';
import CampaignsView from './views/CampaignsView';
import CareersView from './views/CareersView';
import CreateOpportunityView from './views/CreateOpportunityView';
import CareerDetailsView from './views/CareerDetailsView';
import JobApplicantsView from './views/JobApplicantsView';
import ApplicantDetailsView from './views/ApplicantDetailsView';
import SchemesView from './views/SchemesView';
import SchemeDetailsView from './views/SchemeDetailsView';
import SchemeApplicationDetailsView from './views/SchemeApplicationDetailsView';
import CreateSchemeView from './views/CreateSchemeView';
import AchievementsView from './views/AchievementsView';
import OrgContentView from './views/OrgContentView';
import OrgProfileView from './views/OrgProfileView';
import TicketsView from './views/TicketsView';
import HelpCenterView from './views/HelpCenterView';
import SettingsView from './views/SettingsView';
import NotificationsView from './views/NotificationsView';
import MessagesView from './views/MessagesView';
import NeedsView from './views/NeedsView';
import CreateNeedView from './views/CreateNeedView';

function AppContent() {
  const { activeView, isSidebarCollapsed, isLoading, isInitialLoading, navigateTo, isLoggedIn, selectedJobApplication } = useApp();

  // Keep URL synchronized with auth state (/login vs /)
  useEffect(() => {
    if (isInitialLoading || typeof window === 'undefined') return;
    const path = window.location.pathname;
    if (!isLoggedIn && path !== '/' && path !== '/login') {
      window.history.replaceState({}, '', '/login');
    } else if (isLoggedIn && path === '/login') {
      window.history.replaceState({}, '', '/');
    }
  }, [isLoggedIn, isInitialLoading]);

  useEffect(() => {
    const resetScroll = () => {
      const mainArea = document.getElementById('mainContentArea');
      if (mainArea) {
        mainArea.scrollTop = 0;
      }
      const appFrame = document.getElementById('appFrame');
      if (appFrame && appFrame.style.visibility === 'hidden') {
        appFrame.style.visibility = '';
      }
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    resetScroll();
    requestAnimationFrame(resetScroll);
    const t1 = setTimeout(resetScroll, 50);
    const t2 = setTimeout(resetScroll, 200);
    const t3 = setTimeout(resetScroll, 420);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [activeView, isLoading]);

  if (isInitialLoading) {
    return (
      <div className="desktop-viewport">
        <div className={`desktop-app-frame ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`} id="appFrame">
          <SidebarSkeleton />
          <main className="main-content" id="mainContentArea">
            <HeaderSkeleton />
            <div className="content-fade-in">
              <ViewSkeleton viewKey="dashboard" />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <>
        <OrgLoginScreen />
        <ToastContainer />
      </>
    );
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />;
      case 'events':
        return <EventsView />;
      case 'createEvent':
        return <CreateEventView />;
      case 'eventDetails':
        return <EventDetailsView />;
      case 'eventPasses':
        return <EventPassesView />;
      case 'campaigns':
        return <CampaignsView />;
      case 'careers':
        return <CareersView />;
      case 'careerDetails':
        return <CareerDetailsView />;
      case 'jobApplicants':
        return <JobApplicantsView />;
      case 'applicantDetails':
        return <ApplicantDetailsView key={selectedJobApplication?.id || 'none'} />;
      case 'createOpportunity':
        return <CreateOpportunityView />;
      case 'schemes':
        return <SchemesView />;
      case 'needs':
        return <NeedsView />;
      case 'createNeed':
        return <CreateNeedView />;
      case 'schemeDetails':
        return <SchemeDetailsView />;
      case 'schemeApplicationDetails':
        return <SchemeApplicationDetailsView />;
      case 'createScheme':
        return <CreateSchemeView />;
      case 'achievements':
        return <AchievementsView />;
      case 'orgContent':
        return <OrgContentView />;
      case 'orgProfile':
        return <OrgProfileView />;
      case 'tickets':
        return <TicketsView />;
      case 'support':
      case 'helpCenter':
        return <HelpCenterView />;
      case 'settings':
        return <SettingsView />;
      case 'notifications':
        return <NotificationsView />;
      case 'messages':
        return <MessagesView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="desktop-viewport">
      <div className={`desktop-app-frame ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`} id="appFrame">
        {isInitialLoading ? <SidebarSkeleton /> : <Sidebar />}
        <main className="main-content" id="mainContentArea">
          {isInitialLoading ? <HeaderSkeleton /> : <Header />}
          <div className="content-fade-in" key={activeView + (isLoading ? '-loading' : '-loaded')}>
            <ErrorBoundary onNavigateDashboard={() => navigateTo('dashboard')}>
              {isLoading ? <ViewSkeleton viewKey={activeView} /> : renderActiveView()}
            </ErrorBoundary>
          </div>
        </main>
      </div>

      <MobileBottomNav />
      <ModalManager />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
