import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import SearchBar from '../components/common/SearchBar';
import { EventsTableSkeleton } from '../components/skeletons';
import needsApi from '../api/needsApi';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'All Needs' },
  { key: 'DRAFT', label: 'Drafts' },
  { key: 'PENDING_APPROVAL', label: 'Pending Approval' },
  { key: 'CHANGES_REQUESTED', label: 'Changes Req.' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'PUBLISHED', label: 'Published' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'ARCHIVED', label: 'Archived' },
];

export default function NeedsView() {
  const {
    needs,
    refreshNeeds,
    submitNeed,
    resubmitNeed,
    deleteNeed,
    completeNeed,
    navigateTo,
    setEditingNeed,
    hasPermission,
    showToast,
    userCategory,
  } = useApp();

  const [categories, setCategories] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isTabLoading, setIsTabLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedNeed, setSelectedNeed] = useState(null);
  const [contributions, setContributions] = useState([]);
  const [loadingContributions, setLoadingContributions] = useState(false);

  const canAccessNeeds = hasPermission('needs', 'canView');
  const canCreateNeed = hasPermission('needs', 'canCreate');

  useEffect(() => {
    if (canAccessNeeds) {
      refreshNeeds?.();
      needsApi.listCategories().then(setCategories).catch(() => {});
    }
  }, [canAccessNeeds]);

  if (!canAccessNeeds) {
    return (
      <section className="app-view active" id="viewNeedsBlocked">
        <div className="sheets-console-card full-screen-width" style={{ padding: '48px 24px', textAlign: 'center', maxWidth: 620, margin: '32px auto' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700 }}>Module Not Available for Your Category</h2>
          <p style={{ color: 'var(--neutral-500)', fontSize: 14, lineHeight: 1.5, marginBottom: 20 }}>
            Your category (<strong>{userCategory?.name || 'Current Category'}</strong>) does not have Needs Management enabled.
          </p>
          <button className="btn-primary" onClick={() => navigateTo('dashboard')}>Return to Dashboard</button>
        </div>
      </section>
    );
  }

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshNeeds?.();
      showToast('Needs database refreshed successfully!', 'success');
    } catch {
      showToast('Refreshed local view', 'info');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleFilterChange = (next) => {
    if (next === statusFilter) return;
    setIsTabLoading(true);
    setStatusFilter(next);
    setTimeout(() => setIsTabLoading(false), 220);
  };

  const openContributionsDrawer = async (need) => {
    setSelectedNeed(need);
    setLoadingContributions(true);
    try {
      const list = await needsApi.listContributions(need.id);
      setContributions(list);
    } catch (err) {
      showToast(err.message || 'Could not load responses', 'error');
    } finally {
      setLoadingContributions(false);
    }
  };

  const handleVerifyContribution = async (contribId, status) => {
    if (!selectedNeed) return;
    try {
      await needsApi.verifyContribution(selectedNeed.id, contribId, status);
      showToast(`Response marked as ${status}`, 'success');
      const updatedList = await needsApi.listContributions(selectedNeed.id);
      setContributions(updatedList);
      await refreshNeeds?.();
    } catch (err) {
      showToast(err.message || 'Verification failed', 'error');
    }
  };

  const allNeeds = needs || [];
  const filtered = allNeeds.filter((n) => {
    if (statusFilter !== 'ALL') {
      if (statusFilter === 'PUBLISHED') {
        if (!n.isPublished || !['PUBLISHED', 'PARTIALLY_FULFILLED'].includes(n.status)) return false;
      } else if (statusFilter === 'COMPLETED') {
        if (!['COMPLETED', 'FULFILLED'].includes(n.status)) return false;
      } else if (n.status !== statusFilter) {
        return false;
      }
    }
    if (categoryFilter !== 'ALL' && n.categoryId !== categoryFilter && n.needType !== categoryFilter) return false;
    if (priorityFilter !== 'ALL' && (n.urgencyLevel || '').toLowerCase() !== priorityFilter.toLowerCase()) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const hay = `${n.title || ''} ${n.shortDescription || ''} ${n.city || ''} ${n.location || ''} ${n.categoryName || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const publishedCount = allNeeds.filter((n) => n.isPublished && ['PUBLISHED', 'PARTIALLY_FULFILLED'].includes(n.status)).length;
  const pendingCount = allNeeds.filter((n) => n.status === 'PENDING_APPROVAL').length;
  const draftCount = allNeeds.filter((n) => n.status === 'DRAFT').length;
  const totalResponses = allNeeds.reduce((sum, n) => sum + (Number(n.contributorsCount) || 0), 0);
  const completedCount = allNeeds.filter((n) => ['COMPLETED', 'FULFILLED'].includes(n.status)).length;

  const getStatusBadgeStyle = (n) => {
    if (n.isPublished && ['PUBLISHED', 'PARTIALLY_FULFILLED'].includes(n.status)) {
      return { background: '#DCFCE7', color: '#166534' };
    }
    if (n.status === 'PENDING_APPROVAL') return { background: '#FEF3C7', color: '#92400E' };
    if (n.status === 'APPROVED') return { background: '#E0E7FF', color: '#3730A3' };
    if (n.status === 'REJECTED') return { background: '#FEE2E2', color: '#B91C1C' };
    if (n.status === 'CHANGES_REQUESTED') return { background: '#FFEDD5', color: '#C2410C' };
    if (['COMPLETED', 'FULFILLED'].includes(n.status)) return { background: '#D1FAE5', color: '#065F46' };
    return { background: '#F3F4F6', color: '#374151' };
  };

  return (
    <section className="app-view active" id="viewNeeds">
      <header className="content-header">
        <div className="header-title-group">
          <div className="header-icon-box">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </div>
          <div className="header-text-group">
            <h1 className="page-title">Needs Management</h1>
            <p className="page-subtitle">Create support requests, respond to Admin review feedback, and track community fulfillment.</p>
          </div>
        </div>
        {canCreateNeed && (
          <div className="header-actions">
            <button className="btn-primary" onClick={() => { setEditingNeed(null); navigateTo('createNeed'); }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Create Need</span>
            </button>
          </div>
        )}
      </header>

      {/* Module Stat Grid — matching Events & Careers */}
      <div className="module-stat-grid">
        <div className="module-stat-card" onClick={() => handleFilterChange('PUBLISHED')} style={{ cursor: 'pointer' }}>
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap emerald">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </div>
            <span className="badge-trend-pos">
              <span>{publishedCount} Live</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Total Needs</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value">{allNeeds.length}</span>
              <span className="module-stat-unit">Requests</span>
            </div>
            <div className="module-stat-subtext">{draftCount} drafts • {completedCount} completed</div>
          </div>
        </div>

        <div className="module-stat-card" onClick={() => handleFilterChange('PENDING_APPROVAL')} style={{ cursor: 'pointer' }}>
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap amber">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <span className="badge-trend-pos" style={{ background: pendingCount > 0 ? '#FEF3C7' : undefined, color: pendingCount > 0 ? '#B45309' : undefined }}>
              <span>{pendingCount > 0 ? 'In Review' : 'Clear'}</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Pending Approval</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value">{pendingCount}</span>
              <span className="module-stat-unit">Submitted</span>
            </div>
            <div className="module-stat-subtext">Awaiting Admin verification &amp; publish</div>
          </div>
        </div>

        <div className="module-stat-card">
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap blue">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <span className="badge-trend-pos" style={{ background: 'rgba(99, 54, 235, 0.08)', color: '#6336EB' }}>
              <span>Community</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Community Responses</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value">{totalResponses}</span>
              <span className="module-stat-unit">Supporters</span>
            </div>
            <div className="module-stat-subtext">Volunteer, item &amp; financial pledges</div>
          </div>
        </div>

        <div className="module-stat-card" onClick={() => handleFilterChange('COMPLETED')} style={{ cursor: 'pointer' }}>
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap green">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <span className="badge-trend-pos">
              <span>{allNeeds.length > 0 ? Math.round((completedCount / allNeeds.length) * 100) : 0}%</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Fulfilled &amp; Completed</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value">{completedCount}</span>
              <span className="module-stat-unit">Needs</span>
            </div>
            <div className="module-stat-subtext">Successfully delivered to beneficiaries</div>
          </div>
        </div>
      </div>

      {/* Main Needs Console Card — matching Events & Careers */}
      <div className="sheets-console-card full-screen-width" id="needsTableCard">
        <div className="sheets-console-top-bar">
          <div className="sheets-count-cluster">
            <span className="sheets-count-number">{filtered.length}</span>
            <span className="sheets-count-label">Managed Needs</span>
          </div>

          <div className="sheets-status-filter-pills">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`sheets-filter-pill-btn ${statusFilter === f.key ? 'active' : ''}`}
                onClick={() => handleFilterChange(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="sheets-console-actions">
            <select
              className="kn-input"
              style={{ width: 'auto', minWidth: 140, height: 36, fontSize: 12.5 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select
              className="kn-input"
              style={{ width: 'auto', minWidth: 120, height: 36, fontSize: 12.5 }}
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="ALL">All Priorities</option>
              {['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <SearchBar
              id="needsSearchInput"
              placeholder="Search needs by title, location, category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              width="250px"
            />
            <button
              className="circle-action-btn"
              title="Refresh needs list"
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
                style={{ animation: isRefreshing ? 'spin 0.6s linear infinite' : 'none' }}
              >
                <polyline points="23 4 23 10 17 10" />
                <polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
            </button>
          </div>
        </div>

        {/* Needs Table */}
        <div style={{ overflowX: 'auto' }}>
          {isTabLoading ? (
            <EventsTableSkeleton rows={5} />
          ) : (
            <table className="recent-products-table" id="needsTable">
              <thead>
                <tr>
                  <th className="col-center" style={{ width: '48px', textAlign: 'center', color: 'var(--neutral-400)', fontSize: '11px' }}>#</th>
                  <th>Need &amp; Location</th>
                  <th>Category</th>
                  <th>Fulfillment</th>
                  <th>Priority &amp; Status</th>
                  <th style={{ width: '205px', minWidth: '205px', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--neutral-500)' }}>
                      No needs match the selected filters. Click "+ Create Need" above to submit a new support request.
                    </td>
                  </tr>
                ) : (
                  filtered.map((n, idx) => {
                    const badgeStyle = getStatusBadgeStyle(n);
                    return (
                      <tr key={n.id}>
                        <td className="col-center" style={{ color: 'var(--neutral-400)', fontSize: '12px', fontWeight: 600 }}>
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: '13.5px', color: '#111827', lineHeight: 1.35 }}>{n.title}</div>
                          <div style={{ fontSize: '12px', color: '#6B7280', marginTop: 3, lineHeight: 1.4 }}>
                            {n.city || n.location || 'India'} • {n.shortDescription || n.description?.slice(0, 65)}
                          </div>
                          {(n.rejectionReason || n.adminFeedback) && (
                            <div style={{ marginTop: 5, fontSize: '11.5px', color: '#B91C1C', background: '#FEF2F2', padding: '3px 8px', borderRadius: 6, display: 'inline-block' }}>
                              Feedback: {n.rejectionReason || n.adminFeedback}
                            </div>
                          )}
                        </td>
                        <td>
                          <span style={{ fontSize: '11.5px', fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: '#F4F3FF', color: '#5925DC', border: '1px solid #EDE9FE', whiteSpace: 'nowrap' }}>
                            {n.categoryName || n.needType}
                          </span>
                        </td>
                        <td style={{ minWidth: 155 }}>
                          <div style={{ maxWidth: 150 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: 5 }}>
                              <span>{n.quantityFulfilled} / {n.quantityNeeded} {n.unit}</span>
                              <span style={{ color: '#6B7280' }}>{n.progressPercent}%</span>
                            </div>
                            <div style={{ height: 5, borderRadius: 999, background: '#E5E7EB', overflow: 'hidden' }}>
                              <div style={{ width: `${n.progressPercent}%`, height: '100%', background: '#6336EB', borderRadius: 999 }} />
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                            <span style={{ fontSize: '11px', fontWeight: 600, padding: '3px 9px', borderRadius: 999, ...badgeStyle }}>
                              {n.status}
                            </span>
                            <span style={{ fontSize: '11.5px', color: '#6B7280' }}>
                              Priority: <strong style={{ color: '#374151', fontWeight: 600 }}>{n.urgencyLevel}</strong>
                            </span>
                          </div>
                        </td>
                        <td style={{ width: '190px', minWidth: '190px', textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: 6, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
                            {['DRAFT', 'REJECTED', 'CHANGES_REQUESTED'].includes(n.status) && (
                              <>
                                <button type="button" className="btn-secondary" style={{ height: 30, padding: '0 10px', fontSize: 12, fontWeight: 600, borderRadius: 8, whiteSpace: 'nowrap' }} onClick={() => { setEditingNeed(n); navigateTo('createNeed'); }}>
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn-primary"
                                  style={{ height: 30, padding: '0 10px', fontSize: 12, fontWeight: 600, borderRadius: 8, whiteSpace: 'nowrap' }}
                                  onClick={() => (n.status === 'DRAFT' ? submitNeed(n.id) : resubmitNeed(n.id))}
                                >
                                  {n.status === 'DRAFT' ? 'Submit' : 'Resubmit'}
                                </button>
                              </>
                            )}
                            {n.status === 'DRAFT' && (
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ height: 30, padding: '0 10px', fontSize: 12, fontWeight: 600, borderRadius: 8, whiteSpace: 'nowrap', color: '#DC2626', borderColor: '#FECACA', background: '#FEF2F2' }}
                                onClick={() => { if (window.confirm(`Delete draft "${n.title}"?`)) deleteNeed(n.id); }}
                              >
                                Delete
                              </button>
                            )}
                            <button type="button" className="btn-secondary" style={{ height: 30, padding: '0 10px', fontSize: 12, fontWeight: 600, borderRadius: 8, whiteSpace: 'nowrap', color: '#6336EB', borderColor: '#D9D6FE', background: '#F4F3FF' }} onClick={() => openContributionsDrawer(n)}>
                              Responses ({n.contributorsCount || 0})
                            </button>
                            {['PUBLISHED', 'PARTIALLY_FULFILLED', 'FULFILLED'].includes(n.status) && (
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ height: 30, padding: '0 10px', fontSize: 12, fontWeight: 600, borderRadius: 8, whiteSpace: 'nowrap', color: '#027A48', borderColor: '#A6F4C5', background: '#ECFDF3' }}
                                onClick={() => { if (window.confirm(`Mark "${n.title}" as Completed?`)) completeNeed(n.id); }}
                              >
                                Complete
                              </button>
                            )}
                          </div>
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

      {/* Responses Drawer Modal */}
      {selectedNeed && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: '100%', maxWidth: 520, background: '#fff', height: '100%', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Community Responses</h2>
                <div style={{ fontSize: 13, color: 'var(--neutral-500)' }}>{selectedNeed.title}</div>
              </div>
              <button type="button" onClick={() => setSelectedNeed(null)} style={{ border: 'none', background: 'transparent', fontSize: 22, cursor: 'pointer' }}>×</button>
            </div>

            {loadingContributions ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--neutral-500)' }}>Loading responses...</div>
            ) : contributions.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--neutral-500)' }}>No responses received yet.</div>
            ) : (
              contributions.map((c) => (
                <div key={c.id} className="sheets-console-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 14 }}>
                    <span>{c.contributorName}</span>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: c.status === 'FULFILLED' || c.status === 'VERIFIED' ? '#DCFCE7' : '#EDE9FE', color: c.status === 'FULFILLED' || c.status === 'VERIFIED' ? '#166534' : '#5B21B6' }}>
                      {c.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--neutral-500)' }}>
                    Type: <strong>{c.supportMethod}</strong> • Qty: <strong>{c.quantityContributed}</strong> • Budget: <strong>₹{c.financialAmount}</strong>
                  </div>
                  {c.contributorPhone && <div style={{ fontSize: 12 }}>Contact: {c.contributorPhone} {c.contributorEmail ? `• ${c.contributorEmail}` : ''}</div>}
                  {c.notes && <div style={{ fontSize: 12, background: '#F9FAFB', padding: 8, borderRadius: 8 }}>{c.notes}</div>}

                  {c.status === 'CONFIRMED' && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <button type="button" className="btn-primary" style={{ fontSize: 12, padding: '5px 10px' }} onClick={() => handleVerifyContribution(c.id, 'VERIFIED')}>Mark Verified</button>
                      <button type="button" className="btn-secondary" style={{ fontSize: 12, padding: '5px 10px' }} onClick={() => handleVerifyContribution(c.id, 'FULFILLED')}>Mark Fulfilled</button>
                      <button type="button" className="btn-secondary" style={{ fontSize: 12, padding: '5px 10px', color: '#DC2626' }} onClick={() => handleVerifyContribution(c.id, 'REJECTED')}>Decline</button>
                    </div>
                  )}
                  {c.status === 'VERIFIED' && (
                    <button type="button" className="btn-primary" style={{ fontSize: 12, padding: '5px 10px', alignSelf: 'flex-start' }} onClick={() => handleVerifyContribution(c.id, 'FULFILLED')}>Mark Fulfilled</button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
