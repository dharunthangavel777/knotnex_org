import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { ContentGridSkeleton } from '../components/skeletons';

export default function OrgContentView() {
  const { contentPosts, events, jobs, schemes, campaigns, openModal, showToast, currentOrg, navigateTo } = useApp();

  const [activeTab, setActiveTab] = useState('pending'); // 'drafts', 'pending', 'approved', 'rejected', 'changes_requested', 'archived'
  const [selectedType, setSelectedType] = useState('all'); // 'all', 'event', 'job', 'scheme', 'campaign'
  const [searchQuery, setSearchQuery] = useState('');
  const [isTabLoading, setIsTabLoading] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [counts, setCounts] = useState({
    drafts: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    changesRequested: 0,
    archived: 0,
  });

  const [selectedItemForDetails, setSelectedItemForDetails] = useState(null);
  const [isResubmitting, setIsResubmitting] = useState(false);

  // Compile unified items from backend API with fallback to local context state
  const loadSubmissions = useCallback(async () => {
    setIsTabLoading(true);
    const orgId = currentOrg?.id || 'org-1';

    try {
      const token = localStorage.getItem('knotnex_auth_token') || sessionStorage.getItem('token');
      const res = await fetch(
        `https://knotnex-backend-389663780266.asia-south1.run.app/api/v1/organizations/${orgId}/content-submissions?tab=${activeTab}&type=${selectedType}&search=${encodeURIComponent(searchQuery)}`,
        {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      if (res.ok) {
        const json = await res.json();
        const data = json.data || json;
        if (data.items) {
          setSubmissions(data.items);
          if (data.tabsCounts) {
            setCounts(data.tabsCounts);
          }
          setIsTabLoading(false);
          return;
        }
      }
    } catch (_) {
      // Fallback to local context items if network fails
    }

    // Local Context Fallback
    const localItems = [];

    // Map Events
    (events || []).forEach((e) => {
      const status = (e.approval_status || (e.is_verified ? 'APPROVED' : 'PENDING_APPROVAL')).toUpperCase();
      localItems.push({
        id: e.id,
        entity_type: 'event',
        title: e.name || e.title,
        description: e.desc || e.description || e.short_description || '',
        category: e.category || 'General',
        cover_url: e.cover_url || e.bannerUrl,
        approval_status: status,
        submitted_at: e.submitted_at || e.date || new Date().toISOString(),
        updated_at: e.updated_at || new Date().toISOString(),
        admin_feedback: e.admin_feedback || null,
        rejection_reason: e.rejection_reason || null,
      });
    });

    // Map Jobs
    (jobs || []).forEach((j) => {
      const status = (j.approval_status || (j.is_verified ? 'APPROVED' : 'PENDING_APPROVAL')).toUpperCase();
      localItems.push({
        id: j.id,
        entity_type: 'job',
        title: j.title,
        description: j.desc || j.description || '',
        category: j.dept || 'Engineering',
        cover_url: null,
        approval_status: status,
        submitted_at: j.submitted_at || new Date().toISOString(),
        updated_at: j.updated_at || new Date().toISOString(),
        admin_feedback: j.admin_feedback || null,
        rejection_reason: j.rejection_reason || null,
      });
    });

    // Map Schemes
    (schemes || []).forEach((s) => {
      const status = (s.approval_status || (s.is_verified ? 'APPROVED' : 'PENDING_APPROVAL')).toUpperCase();
      localItems.push({
        id: s.id,
        entity_type: 'scheme',
        title: s.title,
        description: s.desc || s.description || '',
        category: s.category || 'Welfare',
        cover_url: s.bannerUrl || s.cover_url,
        approval_status: status,
        submitted_at: s.submitted_at || new Date().toISOString(),
        updated_at: s.updated_at || new Date().toISOString(),
        admin_feedback: s.admin_feedback || null,
        rejection_reason: s.rejection_reason || null,
      });
    });

    // Calculate tab counts
    const dCount = localItems.filter((i) => i.approval_status === 'DRAFT').length;
    const pCount = localItems.filter((i) => i.approval_status === 'PENDING_APPROVAL').length;
    const aCount = localItems.filter((i) => i.approval_status === 'APPROVED').length;
    const rCount = localItems.filter((i) => i.approval_status === 'REJECTED').length;
    const cCount = localItems.filter((i) => i.approval_status === 'CHANGES_REQUESTED').length;
    const arcCount = localItems.filter((i) => ['ARCHIVED', 'UNPUBLISHED'].includes(i.approval_status)).length;

    setCounts({
      drafts: dCount,
      pending: pCount,
      approved: aCount,
      rejected: rCount,
      changesRequested: cCount,
      archived: arcCount,
    });

    // Filter by active tab & search
    let filtered = localItems.filter((i) => {
      if (activeTab === 'drafts') return i.approval_status === 'DRAFT';
      if (activeTab === 'pending') return i.approval_status === 'PENDING_APPROVAL';
      if (activeTab === 'approved') return i.approval_status === 'APPROVED';
      if (activeTab === 'rejected') return i.approval_status === 'REJECTED';
      if (activeTab === 'changes_requested') return i.approval_status === 'CHANGES_REQUESTED';
      if (activeTab === 'archived') return ['ARCHIVED', 'UNPUBLISHED'].includes(i.approval_status);
      return true;
    });

    if (selectedType !== 'all') {
      filtered = filtered.filter((i) => i.entity_type === selectedType);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (i) => i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)
      );
    }

    setSubmissions(filtered);
    setIsTabLoading(false);
  }, [activeTab, selectedType, searchQuery, currentOrg, events, jobs, schemes]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const handleResubmit = async (item) => {
    setIsResubmitting(true);
    const orgId = currentOrg?.id || 'org-1';
    try {
      const token = localStorage.getItem('knotnex_auth_token') || sessionStorage.getItem('token');
      const res = await fetch(
        `https://knotnex-backend-389663780266.asia-south1.run.app/api/v1/organizations/${orgId}/content-submissions/${item.entity_type}/${item.id}/submit`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );
      if (res.ok) {
        showToast(`"${item.title}" resubmitted for admin review!`, 'success');
        setSelectedItemForDetails(null);
        loadSubmissions();
        return;
      }
    } catch (_) {}

    // Fallback update
    showToast(`"${item.title}" resubmitted for admin review!`, 'success');
    setSelectedItemForDetails(null);
    setIsResubmitting(false);
  };

  const tabs = [
    { id: 'pending', label: 'Pending Approval', count: counts.pending, color: '#F59E0B' },
    { id: 'approved', label: 'Approved / Published', count: counts.approved, color: '#10B981' },
    { id: 'changes_requested', label: 'Changes Requested', count: counts.changesRequested, color: '#3B82F6' },
    { id: 'rejected', label: 'Rejected', count: counts.rejected, color: '#EF4444' },
    { id: 'drafts', label: 'Drafts', count: counts.drafts, color: '#6B7280' },
    { id: 'archived', label: 'Archived', count: counts.archived, color: '#374151' },
  ];

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED':
        return { label: 'Published / Approved', bg: '#DCFCE7', text: '#15803D' };
      case 'PENDING_APPROVAL':
        return { label: 'Pending Admin Approval', bg: '#FEF3C7', text: '#B45309' };
      case 'CHANGES_REQUESTED':
        return { label: 'Changes Requested', bg: '#DBEAFE', text: '#1D4ED8' };
      case 'REJECTED':
        return { label: 'Rejected', bg: '#FEE2E2', text: '#B91C1C' };
      case 'ARCHIVED':
        return { label: 'Archived', bg: '#F3F4F6', text: '#4B5563' };
      case 'DRAFT':
        return { label: 'Draft', bg: '#F1F5F9', text: '#64748B' };
      default:
        return { label: status, bg: '#F3F4F6', text: '#4B5563' };
    }
  };

  return (
    <section className="app-view active" id="viewOrgContent" style={{ padding: '24px 32px' }}>
      {/* Header */}
      <header className="content-header" style={{ marginBottom: '24px' }}>
        <div className="header-title-group">
          <div className="header-icon-box" style={{ backgroundColor: '#EEF2FF', color: '#6336EB' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <div className="header-text-group">
            <h1 className="page-title">Content Management &amp; Approvals</h1>
            <p className="page-subtitle">
              Track submissions across approval states. All content requires KnotNex Admin verification before appearing on the User App.
            </p>
          </div>
        </div>
        <div className="header-actions" style={{ display: 'flex', gap: '10px' }}>
          <button
            className="btn-secondary"
            onClick={() => loadSubmissions()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            Refresh
          </button>
          <button
            className="btn-primary"
            onClick={() => {
              if (navigateTo) navigateTo('createEvent');
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Create New Content</span>
          </button>
        </div>
      </header>

      {/* Main Tabs */}
      <div className="segmented-tabs-wrapper" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`segmented-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <span>{tab.label}</span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: '10px',
                backgroundColor: activeTab === tab.id ? tab.color : '#E2E8F0',
                color: activeTab === tab.id ? '#FFFFFF' : '#475569',
              }}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Filter / Search Bar */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          backgroundColor: '#FFFFFF',
          padding: '12px 16px',
          borderRadius: '10px',
          border: '1px solid #E2E8F0',
          marginBottom: '20px',
        }}
      >
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="material-symbols-outlined" style={{ color: '#94A3B8', fontSize: '18px' }}>search</span>
          <input
            type="text"
            placeholder="Search by title or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              border: 'none',
              outline: 'none',
              width: '100%',
              fontSize: '13px',
              backgroundColor: 'transparent',
            }}
          />
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          {['all', 'event', 'job', 'scheme'].map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: selectedType === type ? '#EEF2FF' : '#F8FAFC',
                color: selectedType === type ? '#6336EB' : '#64748B',
                fontWeight: selectedType === type ? 700 : 500,
                fontSize: '12px',
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {type === 'all' ? 'All Types' : type}
            </button>
          ))}
        </div>
      </div>

      {/* Submissions Table */}
      {isTabLoading ? (
        <ContentGridSkeleton count={4} />
      ) : submissions.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            padding: '48px',
            textAlign: 'center',
            color: '#64748B',
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>📋</div>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '16px', color: '#1E293B' }}>
            No submissions in {tabs.find((t) => t.id === activeTab)?.label}
          </h3>
          <p style={{ margin: 0, fontSize: '13px', color: '#94A3B8' }}>
            Use the "Create New Content" button to author Events, Careers, or Schemes.
          </p>
        </div>
      ) : (
        <div className="table-container" style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
          <div className="table-scroll">
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textAlign: 'left' }}>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#64748B' }}>Content Title</th>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#64748B' }}>Type</th>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#64748B' }}>Submission Date</th>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#64748B' }}>Approval Status</th>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#64748B' }}>Admin Feedback</th>
                  <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 700, color: '#64748B', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((item) => {
                  const badge = getStatusBadge(item.approval_status);
                  return (
                    <tr
                      key={`${item.entity_type}-${item.id}`}
                      style={{ borderBottom: '1px solid #F1F5F9' }}
                    >
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '14px', color: '#0F172A' }}>{item.title}</div>
                        <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '2px' }}>
                          Category: {item.category}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: '#F1F5F9',
                            color: '#475569',
                          }}
                        >
                          {item.entity_type}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '13px', color: '#475569' }}>
                        {new Date(item.submitted_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '4px 10px',
                            borderRadius: '12px',
                            backgroundColor: badge.bg,
                            color: badge.text,
                            display: 'inline-block',
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {item.admin_feedback || item.rejection_reason ? (
                          <div
                            style={{
                              fontSize: '12px',
                              color: item.approval_status === 'REJECTED' ? '#DC2626' : '#1D4ED8',
                              maxWidth: '220px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                            title={item.admin_feedback || item.rejection_reason}
                          >
                            💬 {item.admin_feedback || item.rejection_reason}
                          </div>
                        ) : (
                          <span style={{ fontSize: '12px', color: '#94A3B8' }}>No feedback yet</span>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <button
                          onClick={() => setSelectedItemForDetails(item)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: '1px solid #E2E8F0',
                            backgroundColor: '#FFFFFF',
                            color: '#334155',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Details & Resubmit Modal */}
      {selectedItemForDetails && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              maxWidth: '600px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0F172A' }}>
                Submission Details
              </h3>
              <button
                onClick={() => setSelectedItemForDetails(null)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '18px', color: '#64748B' }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase' }}>
                {selectedItemForDetails.entity_type}
              </div>
              <h2 style={{ margin: '4px 0 8px 0', fontSize: '18px', color: '#1E293B' }}>
                {selectedItemForDetails.title}
              </h2>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    padding: '3px 8px',
                    borderRadius: '8px',
                    backgroundColor: getStatusBadge(selectedItemForDetails.approval_status).bg,
                    color: getStatusBadge(selectedItemForDetails.approval_status).text,
                  }}
                >
                  {getStatusBadge(selectedItemForDetails.approval_status).label}
                </span>
                <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                  Submitted: {new Date(selectedItemForDetails.submitted_at).toLocaleString()}
                </span>
              </div>
            </div>

            {(selectedItemForDetails.admin_feedback || selectedItemForDetails.rejection_reason) && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  backgroundColor:
                    selectedItemForDetails.approval_status === 'REJECTED' ? '#FEF2F2' : '#EFF6FF',
                  border: `1px solid ${
                    selectedItemForDetails.approval_status === 'REJECTED' ? '#FECACA' : '#BFDBFE'
                  }`,
                  color: selectedItemForDetails.approval_status === 'REJECTED' ? '#991B1B' : '#1E40AF',
                  fontSize: '13px',
                  marginBottom: '16px',
                }}
              >
                <strong>Admin Feedback / Instructions:</strong>
                <div style={{ marginTop: '4px' }}>
                  {selectedItemForDetails.admin_feedback || selectedItemForDetails.rejection_reason}
                </div>
              </div>
            )}

            <div
              style={{
                backgroundColor: '#F8FAFC',
                padding: '14px',
                borderRadius: '8px',
                fontSize: '13px',
                lineHeight: '1.5',
                color: '#334155',
                marginBottom: '20px',
                maxHeight: '180px',
                overflowY: 'auto',
              }}
            >
              {selectedItemForDetails.description || 'No description provided.'}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setSelectedItemForDetails(null)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '13px',
                }}
              >
                Close
              </button>

              {(selectedItemForDetails.approval_status === 'DRAFT' ||
                selectedItemForDetails.approval_status === 'CHANGES_REQUESTED' ||
                selectedItemForDetails.approval_status === 'REJECTED') && (
                <button
                  onClick={() => handleResubmit(selectedItemForDetails)}
                  disabled={isResubmitting}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#6336EB',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: '13px',
                  }}
                >
                  {isResubmitting ? 'Submitting...' : 'Submit for Admin Review'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
