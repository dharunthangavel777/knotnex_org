import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import needsApi from '../api/needsApi';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'DRAFT', label: 'Drafts' },
  { key: 'PENDING_APPROVAL', label: 'Pending Approval' },
  { key: 'CHANGES_REQUESTED', label: 'Changes Requested' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'PUBLISHED', label: 'Published' },
  { key: 'PARTIALLY_FULFILLED', label: 'Partially Fulfilled' },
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
  const [dateFilter, setDateFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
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
      <div className="kn-card" style={{ padding: '40px 24px', textAlign: 'center', maxWidth: 620, margin: '32px auto' }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700 }}>Module Not Available for Your Category</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5, marginBottom: 20 }}>
          Your subcategory (<strong>{userCategory?.name || 'Current Category'}</strong>) does not have Needs Management enabled.
        </p>
        <button className="kn-btn kn-btn-primary" onClick={() => navigateTo('dashboard')}>Return to Dashboard</button>
      </div>
    );
  }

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

  const filtered = (needs || []).filter((n) => {
    if (statusFilter !== 'ALL' && n.status !== statusFilter) return false;
    if (categoryFilter !== 'ALL' && n.categoryId !== categoryFilter && n.needType !== categoryFilter) return false;
    if (priorityFilter !== 'ALL' && (n.urgencyLevel || '').toLowerCase() !== priorityFilter.toLowerCase()) return false;
    if (dateFilter && n.createdAt && !String(n.createdAt).startsWith(dateFilter)) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        n.title?.toLowerCase().includes(q) ||
        n.shortDescription?.toLowerCase().includes(q) ||
        n.needType?.toLowerCase().includes(q) ||
        n.location?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const kpis = [
    { label: 'Total Needs', val: (needs || []).length },
    { label: 'Drafts', val: (needs || []).filter((n) => n.status === 'DRAFT').length },
    { label: 'Pending Approval', val: (needs || []).filter((n) => n.status === 'PENDING_APPROVAL').length },
    { label: 'Approved', val: (needs || []).filter((n) => n.status === 'APPROVED').length },
    { label: 'Published', val: (needs || []).filter((n) => n.isPublished && ['PUBLISHED', 'PARTIALLY_FULFILLED'].includes(n.status)).length },
    { label: 'Rejected', val: (needs || []).filter((n) => n.status === 'REJECTED').length },
    { label: 'Completed', val: (needs || []).filter((n) => ['COMPLETED', 'FULFILLED'].includes(n.status)).length },
    { label: 'Archived', val: (needs || []).filter((n) => n.status === 'ARCHIVED').length },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>Needs Management</h1>
          <p className="page-subtitle" style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
            Create support requests, respond to Admin review feedback, and track community fulfilment.
          </p>
        </div>
        {canCreateNeed && (
          <button type="button" className="kn-btn kn-btn-primary" onClick={() => { setEditingNeed(null); navigateTo('createNeed'); }}>
            + Create Need
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 10 }}>
        {kpis.map((k) => (
          <div key={k.label} className="kn-card" style={{ padding: '12px 14px' }}>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', fontWeight: 500 }}>{k.label}</div>
            <div style={{ fontSize: 21, fontWeight: 700, marginTop: 3 }}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="kn-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              style={{
                padding: '5px 12px',
                borderRadius: 999,
                border: statusFilter === f.key ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                background: statusFilter === f.key ? 'var(--primary)' : '#fff',
                color: statusFilter === f.key ? '#fff' : 'var(--text-primary)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
          <input type="text" className="kn-input" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search title, location..." />
          <select className="kn-input" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="ALL">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="kn-input" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="ALL">All Priorities</option>
            {['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input type="date" className="kn-input" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        </div>
      </div>

      {/* Needs Cards */}
      {filtered.length === 0 ? (
        <div className="kn-card" style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          No needs match the selected filters.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {filtered.map((n) => (
            <div key={n.id} className="kn-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: '#EDE9FE', color: '#5B21B6' }}>
                  {n.categoryName || n.needType}
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: n.isPublished ? '#DCFCE7' : n.status === 'REJECTED' ? '#FEE2E2' : '#FEF3C7', color: n.isPublished ? '#166534' : n.status === 'REJECTED' ? '#B91C1C' : '#92400E' }}>
                  {n.status}
                </span>
              </div>

              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{n.title}</h3>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {n.shortDescription || n.description}
              </p>

              {(n.rejectionReason || n.adminFeedback) && (
                <div style={{ padding: '8px 10px', borderRadius: 8, background: '#FEF2F2', border: '1px solid #FECACA', fontSize: 12, color: '#991B1B' }}>
                  <strong>Admin Feedback:</strong> {n.rejectionReason || n.adminFeedback}
                </div>
              )}

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  <span>{n.quantityFulfilled} / {n.quantityNeeded} {n.unit} fulfilled</span>
                  <span>{n.progressPercent}%</span>
                </div>
                <div style={{ height: 7, borderRadius: 999, background: '#E5E7EB', overflow: 'hidden' }}>
                  <div style={{ width: `${n.progressPercent}%`, height: '100%', background: 'var(--primary)' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)' }}>
                <span>Priority: <strong>{n.urgencyLevel}</strong></span>
                <span>Responses: <strong>{n.contributorsCount || 0}</strong></span>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                {['DRAFT', 'REJECTED', 'CHANGES_REQUESTED'].includes(n.status) && (
                  <>
                    <button type="button" className="kn-btn kn-btn-outline" style={{ fontSize: 12, padding: '6px 11px' }} onClick={() => { setEditingNeed(n); navigateTo('createNeed'); }}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="kn-btn kn-btn-primary"
                      style={{ fontSize: 12, padding: '6px 11px' }}
                      onClick={() => (n.status === 'DRAFT' ? submitNeed(n.id) : resubmitNeed(n.id))}
                    >
                      {n.status === 'DRAFT' ? 'Submit for Approval' : 'Resubmit'}
                    </button>
                  </>
                )}
                {n.status === 'DRAFT' && (
                  <button
                    type="button"
                    className="kn-btn kn-btn-outline"
                    style={{ fontSize: 12, padding: '6px 11px', color: '#DC2626', borderColor: '#FECACA' }}
                    onClick={() => { if (window.confirm(`Delete draft "${n.title}"?`)) deleteNeed(n.id); }}
                  >
                    Delete Draft
                  </button>
                )}
                <button type="button" className="kn-btn kn-btn-outline" style={{ fontSize: 12, padding: '6px 11px' }} onClick={() => openContributionsDrawer(n)}>
                  Responses ({n.contributorsCount || 0})
                </button>
                {['PUBLISHED', 'PARTIALLY_FULFILLED', 'FULFILLED'].includes(n.status) && (
                  <button
                    type="button"
                    className="kn-btn kn-btn-outline"
                    style={{ fontSize: 12, padding: '6px 11px', color: '#166534', borderColor: '#BBF7D0' }}
                    onClick={() => { if (window.confirm(`Mark "${n.title}" as Completed?`)) completeNeed(n.id); }}
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Responses Drawer Modal */}
      {selectedNeed && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: '100%', maxWidth: 520, background: '#fff', height: '100%', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Community Responses</h2>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{selectedNeed.title}</div>
              </div>
              <button type="button" onClick={() => setSelectedNeed(null)} style={{ border: 'none', background: 'transparent', fontSize: 20, cursor: 'pointer' }}>×</button>
            </div>

            {loadingContributions ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading responses...</div>
            ) : contributions.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>No responses received yet.</div>
            ) : (
              contributions.map((c) => (
                <div key={c.id} className="kn-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 14 }}>
                    <span>{c.contributorName}</span>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: c.status === 'FULFILLED' || c.status === 'VERIFIED' ? '#DCFCE7' : '#EDE9FE', color: c.status === 'FULFILLED' || c.status === 'VERIFIED' ? '#166534' : '#5B21B6' }}>
                      {c.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Type: <strong>{c.supportMethod}</strong> • Qty: <strong>{c.quantityContributed}</strong> • Budget: <strong>₹{c.financialAmount}</strong>
                  </div>
                  {c.contributorPhone && <div style={{ fontSize: 12 }}>Contact: {c.contributorPhone} {c.contributorEmail ? `• ${c.contributorEmail}` : ''}</div>}
                  {c.notes && <div style={{ fontSize: 12, background: '#F9FAFB', padding: 8, borderRadius: 8 }}>{c.notes}</div>}

                  {c.status === 'CONFIRMED' && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <button type="button" className="kn-btn kn-btn-primary" style={{ fontSize: 12, padding: '5px 10px' }} onClick={() => handleVerifyContribution(c.id, 'VERIFIED')}>Mark Verified</button>
                      <button type="button" className="kn-btn kn-btn-outline" style={{ fontSize: 12, padding: '5px 10px' }} onClick={() => handleVerifyContribution(c.id, 'FULFILLED')}>Mark Fulfilled</button>
                      <button type="button" className="kn-btn kn-btn-outline" style={{ fontSize: 12, padding: '5px 10px', color: '#DC2626' }} onClick={() => handleVerifyContribution(c.id, 'REJECTED')}>Decline</button>
                    </div>
                  )}
                  {c.status === 'VERIFIED' && (
                    <button type="button" className="kn-btn kn-btn-primary" style={{ fontSize: 12, padding: '5px 10px', alignSelf: 'flex-start' }} onClick={() => handleVerifyContribution(c.id, 'FULFILLED')}>Mark Fulfilled</button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
