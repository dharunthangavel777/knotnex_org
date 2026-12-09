import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getJobPoster, getUserAvatar } from '../data/initialData';
import { AttendeesTableSkeleton } from '../components/skeletons';
import SearchBar from '../components/common/SearchBar';
import BackButton from '../components/common/BackButton';
import { downloadCSV } from '../utils/csvExport';
import { formatCareerDate, getStageBadgeStyle } from '../utils/careerHelpers';
import jobsApi from '../api/jobsApi';

function normalizeJobApplication(a, job) {
  const rawName = a.full_name || a.user_name || a.name || a.candidate || 'Candidate';
  const rawStage = a.stage || a.status || 'Applied';
  return {
    ...a,
    id: String(a.id),
    job_id: String(a.job_id || a.jobId || job?.id || ''),
    job_title: a.job_title || a.role || a.jobTitle || job?.title || 'Job Position',
    full_name: rawName,
    name: rawName,
    email: a.email || a.user_email || '',
    phone: a.phone || '',
    avatar_url: a.avatar_url || a.avatar || '',
    resume_url: a.resume_url || a.resumeUrl || '',
    cover_letter: a.cover_letter || a.coverLetter || '',
    portfolio_url: a.portfolio_url || a.portfolioUrl || '',
    accommodation_notes: a.accommodation_notes || a.accommodationNotes || '',
    reviewer_notes: a.reviewer_notes || a.reviewerNotes || '',
    disability_type: a.disability_type || '',
    stage: rawStage,
    status: rawStage,
    appliedDate: formatCareerDate(a.created_at || a.appliedAt || a.date),
  };
}

export default function JobApplicantsView() {
  const {
    selectedJob,
    applications,
    navigateTo,
    selectJobApplication,
    showToast,
  } = useApp();

  const [loadedState, setLoadedState] = useState({ jobId: null, rows: [] });
  const [searchTerm, setSearchTerm] = useState('');
  const [stageFilter, setStageFilter] = useState('all');

  const selectedJobId = selectedJob?.id ? String(selectedJob.id) : null;
  const selectedJobTitle = selectedJob?.title || 'Job Position';
  const isLoadingApps = Boolean(selectedJobId) && loadedState.jobId !== selectedJobId;
  const applicants = selectedJobId && loadedState.jobId === selectedJobId ? loadedState.rows : [];

  useEffect(() => {
    let isMounted = true;
    if (!selectedJobId) {
      return () => {
        isMounted = false;
      };
    }

    jobsApi
      .getJobApplications(selectedJobId)
      .then((rows) => {
        if (!isMounted) return;
        let sourceRows = Array.isArray(rows) ? rows : [];

        if (sourceRows.length === 0 && Array.isArray(applications) && applications.length > 0) {
          sourceRows = applications.filter(
            (a) => String(a.job_id || a.jobId || '') === selectedJobId
          );
        } else {
          sourceRows = sourceRows.filter((a) =>
            a.job_id || a.jobId ? String(a.job_id || a.jobId) === selectedJobId : true
          );
        }

        const jobMeta = { id: selectedJobId, title: selectedJobTitle };
        setLoadedState({
          jobId: selectedJobId,
          rows: sourceRows.map((a) => normalizeJobApplication(a, jobMeta)),
        });
      })
      .catch(() => {
        if (!isMounted) return;
        const jobMeta = { id: selectedJobId, title: selectedJobTitle };
        const fallback = (applications || [])
          .filter((a) => String(a.job_id || a.jobId || '') === selectedJobId)
          .map((a) => normalizeJobApplication(a, jobMeta));
        setLoadedState({ jobId: selectedJobId, rows: fallback });
      });

    return () => {
      isMounted = false;
    };
  }, [selectedJobId, selectedJobTitle, applications]);

  if (!selectedJob) {
    return (
      <section className="app-view active" id="viewJobApplicants">
        <div style={{ padding: '48px 24px', textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '20px', color: 'var(--text-primary)' }}>
            No job position selected
          </h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '14px' }}>
            Choose a job posting in Careers to view its applicants.
          </p>
          <BackButton onClick={() => navigateTo('careers')} label="Back to Careers" />
        </div>
      </section>
    );
  }

  const job = selectedJob;
  const poster = getJobPoster(job);

  const stageCounts = {
    applied: applicants.filter((c) => String(c.stage).toLowerCase() === 'applied').length,
    review: applicants.filter((c) => String(c.stage).toLowerCase().includes('review')).length,
    shortlisted: applicants.filter((c) => String(c.stage).toLowerCase().includes('shortlist')).length,
    interview: applicants.filter((c) => String(c.stage).toLowerCase().includes('interview')).length,
    selected: applicants.filter((c) => {
      const st = String(c.stage).toLowerCase();
      return st === 'selected' || st === 'hired' || st === 'offered';
    }).length,
    rejected: applicants.filter((c) => String(c.stage).toLowerCase().includes('reject')).length,
  };

  const filteredApplicants = applicants.filter((cand) => {
    const st = String(cand.stage || '').toLowerCase();
    if (stageFilter === 'applied' && st !== 'applied') return false;
    if (stageFilter === 'review' && !st.includes('review')) return false;
    if (stageFilter === 'shortlisted' && !st.includes('shortlist')) return false;
    if (stageFilter === 'interview' && !st.includes('interview')) return false;
    if (stageFilter === 'selected' && st !== 'selected' && st !== 'hired' && st !== 'offered') return false;
    if (stageFilter === 'rejected' && !st.includes('reject')) return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const hit =
        (cand.full_name || '').toLowerCase().includes(q) ||
        (cand.email || '').toLowerCase().includes(q) ||
        (cand.phone || '').toLowerCase().includes(q) ||
        (cand.stage || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const handleExportCSV = () => {
    const headers = ['#', 'Applicant Name', 'Email', 'Phone', 'Applied Position', 'Applied Date', 'Stage', 'Resume URL'];
    const rows = filteredApplicants.map((c, idx) => [
      String(idx + 1).padStart(2, '0'),
      c.full_name,
      c.email || 'Not provided',
      c.phone || 'Not provided',
      job.title,
      c.appliedDate,
      c.stage,
      c.resume_url || 'Not uploaded',
    ]);
    downloadCSV(`${(job.title || 'job').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_applicants.csv`, headers, rows);
    showToast(`Exported ${filteredApplicants.length} applicants for ${job.title}`, 'success');
  };

  return (
    <section className="app-view active" id="viewJobApplicants">
      <div className="event-details-wrapper">
        {/* 1. Breadcrumb Navigation */}
        <nav className="event-breadcrumb-bar" aria-label="Breadcrumb">
          <span className="breadcrumb-link" onClick={() => navigateTo('dashboard')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            </svg>
            <span>Dashboard</span>
          </span>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-link" onClick={() => navigateTo('careers')}>
            Careers
          </span>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-link" onClick={() => navigateTo('careerDetails')}>
            {job.title}
          </span>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-current">Applicants</span>
        </nav>

        {/* 2. Top Header Toolbar */}
        <header className="event-header-top">
          <div className="event-title-cluster">
            <button
              type="button"
              className="btn-back-circle"
              id="btnBackToCareersFromApplicants"
              onClick={() => navigateTo('careers')}
              title="Back to Careers"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <div className="event-detail-poster-wrap" title={job.title}>
              <img src={poster} alt={job.title} className="event-detail-poster-img" />
            </div>
            <div className="event-heading-text">
              <div className="event-main-title" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span>{job.title} — Applicants</span>
                <span
                  style={{
                    background: '#F4F3FF',
                    color: '#6336EB',
                    border: '1px solid #D9D6FE',
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '2px 10px',
                    borderRadius: '9999px',
                  }}
                >
                  {applicants.length} {applicants.length === 1 ? 'Application' : 'Applications'}
                </span>
              </div>
              <p className="event-sub-desc">
                {job.dept || 'General'} · {job.location || 'Remote'} · {job.type || 'Full-time'}
              </p>
            </div>
          </div>

          <div className="event-header-actions-group">
            <button
              type="button"
              className="btn-header-action secondary"
              onClick={() => navigateTo('careerDetails')}
            >
              <span>Job Overview</span>
            </button>
            <button
              type="button"
              className="btn-header-action secondary"
              onClick={handleExportCSV}
              disabled={filteredApplicants.length === 0}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export CSV</span>
            </button>
          </div>
        </header>

        {/* 3. Summary KPI Cards */}
        <div className="module-stat-grid">
          <div className="module-stat-card">
            <div className="module-stat-card-top">
              <div className="module-stat-icon-wrap brand">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
            </div>
            <div className="module-stat-info">
              <span className="module-stat-label">Total Applications</span>
              <div className="module-stat-value-row">
                <span className="module-stat-value" id="jobApplicantsTotalCount">{applicants.length}</span>
                <span className="module-stat-unit">Candidates</span>
              </div>
              <div className="module-stat-subtext">Filtered exclusively for this role</div>
            </div>
          </div>

          <div className="module-stat-card">
            <div className="module-stat-card-top">
              <div className="module-stat-icon-wrap amber">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
            </div>
            <div className="module-stat-info">
              <span className="module-stat-label">Applied &amp; In Review</span>
              <div className="module-stat-value-row">
                <span className="module-stat-value">{stageCounts.applied + stageCounts.review}</span>
                <span className="module-stat-unit">Profiles</span>
              </div>
              <div className="module-stat-subtext">Awaiting recruiter screening</div>
            </div>
          </div>

          <div className="module-stat-card">
            <div className="module-stat-card-top">
              <div className="module-stat-icon-wrap green">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
            </div>
            <div className="module-stat-info">
              <span className="module-stat-label">Shortlisted</span>
              <div className="module-stat-value-row">
                <span className="module-stat-value">{stageCounts.shortlisted}</span>
                <span className="module-stat-unit">Candidates</span>
              </div>
              <div className="module-stat-subtext">Selected for next round</div>
            </div>
          </div>

          <div className="module-stat-card">
            <div className="module-stat-card-top">
              <div className="module-stat-icon-wrap blue">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="7" width="20" height="14" rx="2" />
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                </svg>
              </div>
            </div>
            <div className="module-stat-info">
              <span className="module-stat-label">Interview / Selected</span>
              <div className="module-stat-value-row">
                <span className="module-stat-value">{stageCounts.interview + stageCounts.selected}</span>
                <span className="module-stat-unit">Candidates</span>
              </div>
              <div className="module-stat-subtext">Active interviews &amp; offers</div>
            </div>
          </div>
        </div>

        {/* 4. Applicants Table Card */}
        <div className="attendee-console-card">
          <div className="attendee-console-top-bar">
            <div className="attendee-count-cluster">
              <span className="attendee-count-number">{filteredApplicants.length}</span>
              <span className="attendee-count-label">
                {filteredApplicants.length === 1 ? 'Applicant' : 'Applicants'}
              </span>
            </div>

            <div className="attendee-status-filter-pills">
              <button
                type="button"
                className={`attendee-filter-pill-btn ${stageFilter === 'all' ? 'active' : ''}`}
                onClick={() => setStageFilter('all')}
              >
                All ({applicants.length})
              </button>
              <button
                type="button"
                className={`attendee-filter-pill-btn ${stageFilter === 'applied' ? 'active' : ''}`}
                onClick={() => setStageFilter('applied')}
              >
                Applied ({stageCounts.applied})
              </button>
              <button
                type="button"
                className={`attendee-filter-pill-btn ${stageFilter === 'review' ? 'active' : ''}`}
                onClick={() => setStageFilter('review')}
              >
                Under Review ({stageCounts.review})
              </button>
              <button
                type="button"
                className={`attendee-filter-pill-btn ${stageFilter === 'shortlisted' ? 'active' : ''}`}
                onClick={() => setStageFilter('shortlisted')}
              >
                Shortlisted ({stageCounts.shortlisted})
              </button>
              <button
                type="button"
                className={`attendee-filter-pill-btn ${stageFilter === 'interview' ? 'active' : ''}`}
                onClick={() => setStageFilter('interview')}
              >
                Interview ({stageCounts.interview})
              </button>
              <button
                type="button"
                className={`attendee-filter-pill-btn ${stageFilter === 'selected' ? 'active' : ''}`}
                onClick={() => setStageFilter('selected')}
              >
                Selected ({stageCounts.selected})
              </button>
              {stageCounts.rejected > 0 && (
                <button
                  type="button"
                  className={`attendee-filter-pill-btn ${stageFilter === 'rejected' ? 'active' : ''}`}
                  onClick={() => setStageFilter('rejected')}
                >
                  Rejected ({stageCounts.rejected})
                </button>
              )}
            </div>

            <div className="attendee-console-actions">
              <SearchBar
                id="jobApplicantsSearchInput"
                placeholder="Search applicants by name, email, phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                width="300px"
              />
            </div>
          </div>

          <div className="table-responsive-wrapper" style={{ overflowX: 'auto' }}>
            {isLoadingApps ? (
              <AttendeesTableSkeleton rows={5} />
            ) : (
              <table className="recent-products-table" id="jobApplicantsTable">
                <colgroup>
                  <col style={{ width: '48px' }} />
                  <col style={{ width: '28%' }} />
                  <col style={{ width: '18%' }} />
                  <col style={{ width: '15%' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '140px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th className="col-center" style={{ width: '48px', color: 'var(--neutral-400)', fontSize: '11px' }}>#</th>
                    <th>Candidate</th>
                    <th>Phone Number</th>
                    <th>Date Applied</th>
                    <th>Stage</th>
                    <th className="col-right">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplicants.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--neutral-500)' }}>
                        {applicants.length === 0
                          ? `No applications submitted for "${job.title}" yet.`
                          : 'No applicants match the current search or stage filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredApplicants.map((cand, idx) => {
                      const badgeStyle = getStageBadgeStyle(cand.stage);
                      return (
                        <tr
                          key={cand.id || idx}
                          style={{ cursor: 'pointer' }}
                          onClick={() => selectJobApplication(cand, 'jobApplicants')}
                        >
                          <td className="col-center" style={{ color: 'var(--neutral-400)', fontWeight: 600, fontSize: '12px' }}>
                            {(idx + 1).toString().padStart(2, '0')}
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <img
                                src={getUserAvatar({ avatar: cand.avatar_url || cand.avatar }, idx)}
                                alt={cand.full_name}
                                style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-default)' }}
                              />
                              <div>
                                <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                                  {cand.full_name}
                                </div>
                                <div style={{ fontSize: '11.5px', color: 'var(--text-tertiary)' }}>
                                  {cand.email || 'Email not provided'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                            {cand.phone || 'Not provided'}
                          </td>
                          <td style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                            {cand.appliedDate}
                          </td>
                          <td>
                            <span
                              className="status-badge"
                              style={{
                                ...badgeStyle,
                                fontSize: '11px',
                                padding: '2px 9px',
                                borderRadius: '9999px',
                                fontWeight: 600,
                              }}
                            >
                              ● {cand.stage}
                            </span>
                          </td>
                          <td className="col-right" onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{
                                  height: '30px',
                                  padding: '0 12px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: '#6336EB',
                                  borderColor: '#D9D6FE',
                                  background: '#F4F3FF',
                                }}
                                onClick={() => selectJobApplication(cand, 'jobApplicants')}
                              >
                                View Details
                              </button>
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
      </div>
    </section>
  );
}
