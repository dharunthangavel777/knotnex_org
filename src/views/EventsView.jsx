import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getEventPoster } from '../data/initialData';
import { EventsTableSkeleton } from '../components/skeletons';
import SearchBar from '../components/common/SearchBar';

export default function EventsView() {
  const {
    events,
    registrations,
    tickets,
    navigateTo,
    selectEvent,
    showToast,
    updateEvent,
    startEditEvent,
    loadBackendData,
    openModal
  } = useApp();

  const handleToggleEventActive = (ev) => {
    const isCurrentlyActive = ev.status !== 'inactive' && ev.active !== false;
    const nextActive = !isCurrentlyActive;
    if (updateEvent) {
      updateEvent(ev.id, {
        status: nextActive ? (ev._prevStatus || 'upcoming') : 'inactive',
        _prevStatus: isCurrentlyActive ? ev.status : ev._prevStatus,
        active: nextActive
      });
    }
    showToast(`Event "${ev.name}" is now ${nextActive ? 'Active' : 'Inactive'}`, nextActive ? 'success' : 'info');
  };

  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isTabLoading, setIsTabLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (loadBackendData) {
        await loadBackendData();
      }
      showToast('Events database refreshed successfully!', 'success');
    } catch {
      showToast('Refreshed local view', 'info');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleFilterChange = (newFilter) => {
    if (newFilter === filter) return;
    setIsTabLoading(true);
    setFilter(newFilter);
    setTimeout(() => {
      setIsTabLoading(false);
    }, 280);
  };

  const parseTicketPrice = (price) => {
    if (typeof price === 'number') return price;
    if (!price) return 0;
    const num = parseInt(String(price).replace(/[^0-9]/g, ''), 10);
    return isNaN(num) ? 0 : num;
  };

  // Compute real KPI totals from backend records
  const totalRegistered = events.reduce((sum, e) => sum + (Number(e.registered) || 0), 0);
  const totalRevenue = events.reduce((sum, e) => sum + ((Number(e.registered) || 0) * parseTicketPrice(e.ticketPrice)), 0);
  const publishedEventsCount = events.filter(e => ['published', 'upcoming', 'ongoing'].includes((e.status || '').toLowerCase())).length;
  const paidEventsCount = events.filter(e => parseTicketPrice(e.ticketPrice) > 0).length;
  const totalTicketsCount = (tickets || []).length;
  const inReviewTicketsCount = (tickets || []).filter(t => ['open', 'pending', 'in_review', 'in_progress'].includes((t.status || '').toLowerCase())).length;
  const checkedInCount = (registrations || []).filter(r => r.checkedIn || r.checked_in_at || r.status === 'attended' || r.status === 'used').length;
  const checkInRate = (registrations || []).length > 0
    ? Math.round((checkedInCount / registrations.length) * 1000) / 10
    : 0;

  const filteredEvents = events.filter(e => {
    if (filter === 'pending_verification' && (e.status !== 'pending_verification' && e.status !== 'pending')) return false;
    if (filter !== 'all' && filter !== 'pending_verification' && e.status !== filter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const match = e.name.toLowerCase().includes(q) ||
        (e.location && e.location.toLowerCase().includes(q)) ||
        (e.category && e.category.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <section className="app-view active" id="viewEvents">
      <header className="content-header">
        <div className="header-title-group">
          <div className="header-icon-box">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="3" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <path d="M9 16l2 2 4-4" />
            </svg>
          </div>
          <div className="header-text-group">
            <h1 className="page-title" id="eventsViewTitle">Events Management</h1>
            <p className="page-subtitle" id="eventsViewSubtitle">Create, monitor, and manage organizational conferences, hackathons, and workshops.</p>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn-primary" id="btnOpenCreateEventModal" onClick={() => navigateTo('createEvent')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Create Event</span>
          </button>
        </div>
      </header>

      {/* Module Stat Grid */}
      <div className="module-stat-grid">
        <div className="module-stat-card" id="cardEvTotalReg" title="View attendee registrations">
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap emerald">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <span className="badge-trend-pos">
              <span>{publishedEventsCount} Published</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Total Registrations</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value" id="evMetricTotalRegistrations">{totalRegistered.toLocaleString()}</span>
              <span className="module-stat-unit">Attendees</span>
            </div>
            <div className="module-stat-subtext">Across {events.length} organizational events</div>
          </div>
        </div>

        <div className="module-stat-card" id="cardEvTotalRevenue" title="Event ticketing & booking revenue">
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap green">
              <span style={{ fontSize: '19px', fontWeight: 700, lineHeight: 1 }}>₹</span>
            </div>
            <span className="badge-trend-pos">
              <span>{paidEventsCount} Paid</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Total Revenue (INR)</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value" id="evMetricTotalRevenue">₹{totalRevenue.toLocaleString('en-IN')}</span>
            </div>
            <div className="module-stat-subtext">Pass sales &amp; ticket bookings</div>
          </div>
        </div>

        <div className="module-stat-card" id="cardEvTicketsRaised" title="Attendee support requests and tickets">
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap blue">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="6" width="20" height="12" rx="2" />
                <path d="M6 12h.01M18 12h.01" />
                <line x1="10" y1="12" x2="14" y2="12" />
              </svg>
            </div>
            <span className="badge-trend-pos" style={{ background: 'rgba(99, 54, 235, 0.08)', color: '#6336EB' }}>
              <span>{inReviewTicketsCount} Open</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Tickets Raised by Users</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value" id="evMetricTicketsRaised">{totalTicketsCount}</span>
              <span className="module-stat-unit">Inquiries</span>
            </div>
            <div className="module-stat-subtext">Gate entry queries &amp; support tickets</div>
          </div>
        </div>

        <div className="module-stat-card" id="cardEvCheckInTurnout" title="Gate attendance rate">
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap amber">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <span className="badge-trend-pos">
              <span>{checkedInCount} Checked In</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Avg. Check-In Turnout</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value" id="evMetricCheckInRate">{checkInRate}%</span>
              <span className="module-stat-unit">Rate</span>
            </div>
            <div className="module-stat-subtext">Real-time QR pass scanner verified</div>
          </div>
        </div>
      </div>

      {/* Main Events Console Card */}
      <div className="sheets-console-card full-screen-width" id="eventsTableCard">
        <div className="sheets-console-top-bar">
          <div className="sheets-count-cluster">
            <span className="sheets-count-number" id="eventsActiveCount">{filteredEvents.length}</span>
            <span className="sheets-count-label">Managed Events</span>
          </div>

          <div className="sheets-status-filter-pills">
            <button
              className={`sheets-filter-pill-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => handleFilterChange('all')}
            >
              All Events ({events.length})
            </button>
            <button
              className={`sheets-filter-pill-btn ${filter === 'upcoming' ? 'active' : ''}`}
              onClick={() => handleFilterChange('upcoming')}
            >
              Upcoming ({events.filter(e => e.status === 'upcoming').length})
            </button>
            <button
              className={`sheets-filter-pill-btn ${filter === 'ongoing' ? 'active' : ''}`}
              onClick={() => handleFilterChange('ongoing')}
            >
              Ongoing ({events.filter(e => e.status === 'ongoing').length})
            </button>
            <button
              className={`sheets-filter-pill-btn ${filter === 'completed' ? 'active' : ''}`}
              onClick={() => handleFilterChange('completed')}
            >
              Completed ({events.filter(e => e.status === 'completed').length})
            </button>
            <button
              className={`sheets-filter-pill-btn ${filter === 'pending_verification' ? 'active' : ''}`}
              onClick={() => handleFilterChange('pending_verification')}
            >
              Pending Verification ({events.filter(e => e.status === 'pending_verification' || e.status === 'pending').length})
            </button>
          </div>

          <div className="sheets-console-actions">
            <SearchBar
              id="eventsSearchInput"
              placeholder="Search events by name, location, category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              width="320px"
            />
            <button
              className="circle-action-btn"
              id="btnRefreshEventsList"
              title="Refresh events list"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                style={{
                  animation: isRefreshing ? 'spin 0.6s linear infinite' : 'none',
                  transition: 'transform 0.2s ease'
                }}
              >
                <polyline points="23 4 23 10 17 10" />
                <polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
            </button>
          </div>
        </div>

        {/* Events Table */}
        <div style={{ overflowX: 'auto' }} id="eventsTableWrapper">
          {isTabLoading ? (
            <EventsTableSkeleton rows={5} />
          ) : (
            <table className="recent-products-table" id="eventsTable">
              <colgroup>
                <col style={{ width: '48px' }} />
                <col style={{ width: '32%' }} />
                <col style={{ width: '14%' }} />
                <col style={{ width: '18%' }} />
                <col style={{ width: '16%' }} />
                <col style={{ width: '135px' }} />
                <col style={{ width: '90px' }} />
              </colgroup>
              <thead>
                <tr>
                  <th className="col-center" style={{ width: '48px', minWidth: '48px', maxWidth: '48px', textAlign: 'center', color: 'var(--neutral-400)', fontSize: '11px', padding: '12px 0' }}>#</th>
                  <th>Event &amp; Venue</th>
                  <th>Category</th>
                  <th>Registrations</th>
                  <th>Date / Schedule</th>
                  <th className="col-center" style={{ width: '135px', minWidth: '135px', textAlign: 'center' }}>Actions</th>
                  <th className="col-center" style={{ width: '90px', minWidth: '90px', textAlign: 'center' }}>Active</th>
                </tr>
              </thead>
              <tbody id="eventsTableBody">
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--neutral-500)' }}>
                      No events found. Click "+ Create Event" above to launch your first organizational conference or workshop.
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((ev, idx) => {
                    const pct = Math.min(100, Math.round(((ev.registered || 0) / (ev.capacity || 1)) * 100));
                    const isActive = ev.status !== 'inactive' && ev.active !== false;
                    return (
                      <tr key={ev.id} style={{ cursor: 'pointer' }} onClick={() => selectEvent(ev.id)}>
                      <td className="col-center" style={{ textAlign: 'center', color: 'var(--neutral-400)', fontWeight: 600, fontSize: '12px' }}>
                        {(idx + 1).toString().padStart(2, '0')}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <img
                            src={getEventPoster(ev)}
                            alt=""
                            style={{ width: '44px', height: '44px', borderRadius: '10px', objectFit: 'cover', border: '1px solid #ECECEC' }}
                          />
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '14px' }}>
                                {ev.name}
                              </span>
                              {(ev.status === 'pending_verification' || ev.status === 'pending') && (
                                <span style={{ background: '#FEF0C7', color: '#B54708', border: '1px solid #FEDF89', fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '12px' }}>
                                  ● Pending Verification
                                </span>
                              )}
                              {ev.status === 'rejected' && (
                                <span style={{ background: '#FEE4E2', color: '#D92D20', border: '1px solid #FECDCA', fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '12px' }}>
                                  ● Rejected{ev.rejection_reason ? `: ${ev.rejection_reason.substring(0, 20)}...` : ''}
                                </span>
                              )}
                              {(ev.hasPendingRevision || ev.has_pending_revision) && (
                                <span style={{ background: '#FEF0C7', color: '#B54708', border: '1px solid #FEDF89', fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '12px' }} title="Updates submitted for Admin review">
                                  ● Revision Under Review
                                </span>
                              )}
                              {(ev.is_verified || ev.isVerified) && !ev.has_pending_revision && !ev.hasPendingRevision && (
                                <span style={{ background: '#ECFDF3', color: '#027A48', border: '1px solid #A6F4C5', fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '12px' }}>
                                  ● Live
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                              {ev.location}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="status-badge-minimal" style={{ background: '#EEF4FF', color: '#3538CD', border: 'none', padding: '3px 9px', borderRadius: '9999px', fontSize: '11px', fontWeight: 600 }}>
                          {ev.category}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 500 }}>
                            <span>{ev.registered} / {ev.capacity}</span>
                            <span style={{ color: 'var(--text-tertiary)' }}>{pct}%</span>
                          </div>
                          <div style={{ width: '100%', height: '5px', background: '#F2F4F7', borderRadius: '9999px', overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: 'var(--knotnex-primary)', borderRadius: '9999px' }} />
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                        {ev.date}
                      </td>
                      <td className="col-center" style={{ width: '190px', minWidth: '190px' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <button
                            className="btn-secondary"
                            style={{ height: '32px', padding: '0 10px', fontSize: '12px', fontWeight: 600 }}
                            onClick={() => selectEvent(ev.id)}
                            title="View event details & attendees"
                          >
                            View
                          </button>
                          <button
                            className="btn-secondary"
                            style={{
                              height: '32px',
                              padding: '0 8px',
                              fontSize: '12px',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              borderColor: '#6336EB',
                              color: '#6336EB',
                              background: '#F9F5FF'
                            }}
                            onClick={() => openModal && openModal('modalQrGateScanner', ev)}
                            title="Scan Attendee Gate QR Pass for this event"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>qr_code_scanner</span>
                            <span>Scan</span>
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ height: '32px', padding: '0 8px', fontSize: '12px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px', borderColor: '#D0D5DD' }}
                            onClick={() => startEditEvent && startEditEvent(ev)}
                            title="Edit this event"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>
                      <td className="col-center" style={{ width: '90px', minWidth: '90px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <label
                          className="active-toggle-ios"
                          title={isActive ? 'Active (Click to Deactivate)' : 'Inactive (Click to Activate)'}
                        >
                          <input
                            type="checkbox"
                            checked={isActive}
                            onChange={() => handleToggleEventActive(ev)}
                          />
                          <span className="active-toggle-slider" />
                        </label>
                      </td>
                    </tr>
                  );
                })
              )}
              </tbody>
            </table>
          )}
        </div>
      </div>
      </section>
    );
  }
