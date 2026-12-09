import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getJobPoster } from '../data/initialData';
import SearchBar from '../components/common/SearchBar';
import { downloadCSV } from '../utils/csvExport';

export default function CareersView() {
  const { jobs, applications, navigateTo, showToast, selectJob, viewJobApplicants, startEditJob } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [jobFilter, setJobFilter] = useState('all');

  const getJobApplicantsCount = (job) => {
    const matchingApps = (applications || []).filter(
      (a) => String(a.job_id || a.jobId || '') === String(job.id)
    ).length;
    return Math.max(Number(job.applicantsCount ?? job.applications_count ?? 0), matchingApps);
  };

  const handleExportCSV = () => {
    const headers = ['#', 'Position Title', 'Department', 'Location', 'Employment Type', 'Compensation', 'Applicants', 'Status'];
    const rows = filteredJobs.map((j, idx) => [
      String(idx + 1).padStart(2, '0'),
      j.title || 'Untitled Role',
      j.dept || 'General',
      j.location || 'Remote',
      j.type || 'Full-time',
      j.salary || 'Competitive',
      getJobApplicantsCount(j),
      (j.status || 'Active').toUpperCase()
    ]);
    downloadCSV('knotnex_job_opportunities.csv', headers, rows);
    showToast('Downloaded knotnex_job_opportunities.csv', 'success');
  };

  const activeJobsCount = jobs.filter(j => j.status === 'active' || j.status === 'open').length;
  const pendingJobsCount = jobs.filter(j => j.status === 'pending_verification' || j.status === 'pending').length;
  const completedJobsCount = jobs.filter(j => j.status === 'closed' || j.status === 'completed').length;
  const totalAppsCount = applications.length;
  const shortlistedAppsCount = applications.filter(a => {
    const st = (a.stage || a.status || '').toLowerCase();
    return st === 'shortlisted' || st === 'interview' || st === 'interview scheduled' || st === 'offered';
  }).length;
  const hiredAppsCount = applications.filter(a => {
    const st = (a.stage || a.status || '').toLowerCase();
    return st === 'hired' || st === 'accepted' || st === 'selected';
  }).length;

  const filteredJobs = jobs.filter(j => {
    if (jobFilter === 'active' && j.status !== 'active' && j.status !== 'open') return false;
    if (jobFilter === 'completed' && j.status !== 'closed' && j.status !== 'completed') return false;
    if (jobFilter === 'pending_verification' && j.status !== 'pending_verification' && j.status !== 'pending') return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const match = j.title.toLowerCase().includes(q) ||
        (j.dept && j.dept.toLowerCase().includes(q)) ||
        (j.location && j.location.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <section className="app-view active" id="viewCareers">
      <header className="content-header">
        <div className="header-title-group">
          <div className="header-icon-box">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="7" width="20" height="14" rx="2" />
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
          </div>
          <div className="header-text-group">
            <h1 className="page-title">Careers &amp; Opportunities</h1>
            <p className="page-subtitle">Publish job openings and manage incoming candidate applications.</p>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn-primary" id="btnOpenCreateJobModal" onClick={() => navigateTo('createOpportunity')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Create Opportunity</span>
          </button>
        </div>
      </header>

      {/* KPI Stats */}
      <div className="module-stat-grid">
        <div className="module-stat-card" id="cardCareersActiveRoles" title="Total open positions">
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap blue">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="7" width="20" height="14" rx="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              </svg>
            </div>
            <span className="badge-trend-pos" style={{ background: 'rgba(99, 54, 235, 0.08)', color: '#6336EB' }}>
              <span>{activeJobsCount} Active</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Active Job Openings</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value" id="careersMetricActiveRoles">{jobs.length}</span>
              <span className="module-stat-unit">Roles</span>
            </div>
            <div className="module-stat-subtext">Across Design, Eng &amp; Operations</div>
          </div>
        </div>

        <div className="module-stat-card" id="cardCareersApplications" title="Candidates in funnel">
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap green">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
              </svg>
            </div>
            <span className="badge-trend-pos">
              <span>{jobs.length} Listed</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Total Applications</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value" id="careersMetricApplications">{totalAppsCount}</span>
              <span className="module-stat-unit">Candidates</span>
            </div>
            <div className="module-stat-subtext">Submitted across open roles</div>
          </div>
        </div>

        <div className="module-stat-card" id="cardCareersShortlisted" title="Candidates in interview">
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap emerald">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <span className="badge-trend-pos" style={{ background: '#F0FDF4', color: '#16A34A' }}>
              <span>Stage 2</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Shortlisted Candidates</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value" id="careersMetricShortlisted">{shortlistedAppsCount}</span>
              <span className="module-stat-unit">Interviews</span>
            </div>
            <div className="module-stat-subtext">Technical &amp; culture rounds active</div>
          </div>
        </div>

        <div className="module-stat-card" id="cardCareersTimeToHire" title="Hired and pending review">
          <div className="module-stat-card-top">
            <div className="module-stat-icon-wrap amber">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <span className="badge-trend-pos" style={{ background: 'rgba(247,144,9,0.1)', color: '#B54708' }}>
              <span>{pendingJobsCount} Pending</span>
            </span>
          </div>
          <div className="module-stat-info">
            <span className="module-stat-label">Hired Candidates</span>
            <div className="module-stat-value-row">
              <span className="module-stat-value" id="careersMetricTimeToHire">{hiredAppsCount}</span>
              <span className="module-stat-unit">Hired</span>
            </div>
            <div className="module-stat-subtext">Completed hiring pipeline</div>
          </div>
        </div>
      </div>

      {/* Main Careers Console Card */}
      <div className="sheets-console-card full-screen-width">
        <div className="sheets-console-top-bar">
          <div className="sheets-status-filter-pills">
            <button
              type="button"
              className={`sheets-filter-pill-btn ${jobFilter === 'all' ? 'active' : ''}`}
              id="filterJobAll"
              onClick={() => setJobFilter('all')}
            >
              All ({jobs.length})
            </button>
            <button
              type="button"
              className={`sheets-filter-pill-btn ${jobFilter === 'active' ? 'active' : ''}`}
              id="filterJobActive"
              onClick={() => setJobFilter('active')}
            >
              Active ({activeJobsCount})
            </button>
            <button
              type="button"
              className={`sheets-filter-pill-btn ${jobFilter === 'completed' ? 'active' : ''}`}
              id="filterJobCompleted"
              onClick={() => setJobFilter('completed')}
            >
              Completed ({completedJobsCount})
            </button>
            <button
              type="button"
              className={`sheets-filter-pill-btn ${jobFilter === 'pending_verification' ? 'active' : ''}`}
              id="filterJobPending"
              onClick={() => setJobFilter('pending_verification')}
            >
              Pending Verification ({pendingJobsCount})
            </button>
          </div>

          <div className="sheets-console-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <SearchBar
              id="careersSearchInput"
              placeholder="Search roles, departments, locations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              width="240px"
            />
            <button
              type="button"
              className="btn-secondary careers-export-csv-btn"
              id="btnExportCareersCsv"
              title="Export job listings to CSV"
              onClick={handleExportCSV}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="careers-table-scroll-container">
          <table className="recent-products-table" id="careersJobsTable">
            <thead>
              <tr>
                <th className="col-center" style={{ color: 'var(--neutral-400)', fontSize: '11px' }}>#</th>
                <th className="careers-col-position">Position &amp; Poster</th>
                <th className="careers-col-dept">Department</th>
                <th className="careers-col-location">Location &amp; Type</th>
                <th className="careers-col-applications">Applications</th>
                <th className="careers-col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--neutral-500)' }}>
                    No career postings found. Click &quot;+ Create Opportunity&quot; to publish a new role.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((j, idx) => {
                  const appCount = getJobApplicantsCount(j);
                  return (
                  <tr
                    key={j.id || idx}
                    style={{ cursor: 'pointer' }}
                    onClick={() => selectJob(j.id)}
                  >
                    <td className="col-center" style={{ color: 'var(--neutral-400)', fontWeight: 600, fontSize: '12px' }}>
                      {(idx + 1).toString().padStart(2, '0')}
                    </td>
                    <td className="careers-col-position">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                        <img
                          src={getJobPoster(j)}
                          alt=""
                          style={{ width: '40px', height: '40px', flexShrink: 0, borderRadius: '8px', objectFit: 'cover', border: '1px solid #ECECEC' }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                              {j.title}
                            </span>
                            {(j.status === 'pending_verification' || j.status === 'pending') && (
                              <span style={{ background: '#FEF0C7', color: '#B54708', border: '1px solid #FEDF89', fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '12px', whiteSpace: 'nowrap' }}>
                                ● Pending Verification
                              </span>
                            )}
                            {j.status === 'rejected' && (
                              <span style={{ background: '#FEE4E2', color: '#D92D20', border: '1px solid #FECDCA', fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '12px', whiteSpace: 'nowrap' }}>
                                ● Rejected{j.rejection_reason ? `: ${j.rejection_reason.substring(0, 20)}...` : ''}
                              </span>
                            )}
                            {(j.hasPendingRevision || j.has_pending_revision) && (
                              <span style={{ background: '#FEF0C7', color: '#B54708', border: '1px solid #FEDF89', fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '12px', whiteSpace: 'nowrap' }} title="Updates submitted for Admin review">
                                ● Revision Under Review
                              </span>
                            )}
                            {(j.is_verified || j.isVerified) && !j.has_pending_revision && !j.hasPendingRevision && (
                              <span style={{ background: '#ECFDF3', color: '#027A48', border: '1px solid #A6F4C5', fontSize: '10.5px', fontWeight: 700, padding: '1px 7px', borderRadius: '12px', whiteSpace: 'nowrap' }}>
                                ● Live
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                            {j.experience || j.experience_level || 'Active hiring'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="careers-col-dept">
                      <span className="status-badge-minimal" style={{ background: '#F4F3FF', color: '#5925DC', fontSize: '11px', padding: '3px 10px', borderRadius: '9999px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {j.dept || 'General'}
                      </span>
                    </td>
                    <td className="careers-col-location" style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      {j.location || 'Remote'} · {j.type || 'Full-time'}
                    </td>
                    <td className="careers-col-applications" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {appCount} {appCount === 1 ? 'candidate' : 'candidates'}
                    </td>
                    <td className="careers-col-actions" onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', flexWrap: 'nowrap' }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          id={`btnJobApplicants-${j.id}`}
                          style={{
                            height: '30px',
                            padding: '0 10px',
                            fontSize: '12px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            flexShrink: 0,
                            color: '#6336EB',
                            borderColor: '#D9D6FE',
                            background: '#F4F3FF',
                          }}
                          onClick={() => viewJobApplicants && viewJobApplicants(j)}
                          title={`View applicants for ${j.title}`}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                          </svg>
                          <span>Applicants</span>
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{
                            height: '30px',
                            padding: '0 10px',
                            fontSize: '12px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            flexShrink: 0,
                          }}
                          onClick={() => selectJob(j.id)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{
                            height: '30px',
                            padding: '0 10px',
                            fontSize: '12px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            flexShrink: 0,
                            borderColor: '#D0D5DD',
                          }}
                          onClick={() => startEditJob && startEditJob(j)}
                          title="Edit this opportunity"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                          </svg>
                          <span>Edit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
  </div>
</section>
  );
}
