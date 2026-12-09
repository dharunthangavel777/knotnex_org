import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getUserAvatar } from '../data/initialData';
import { APPLICATION_STAGES, formatCareerDate, getStageBadgeStyle } from '../utils/careerHelpers';
import jobsApi from '../api/jobsApi';

function parseEducationList(rawEducation) {
  if (!rawEducation) return [];
  let list = rawEducation;
  if (typeof rawEducation === 'string') {
    try {
      const parsed = JSON.parse(rawEducation);
      list = parsed;
    } catch {
      return rawEducation.trim() ? [{ degree: rawEducation.trim() }] : [];
    }
  }
  if (!Array.isArray(list)) {
    return typeof list === 'object' && list !== null ? [list] : [];
  }
  return list
    .map((item) => {
      if (typeof item === 'string') return { degree: item };
      if (item && typeof item === 'object') return item;
      return null;
    })
    .filter(Boolean);
}

function getResumeLabel(url) {
  if (!url) return '';
  try {
    const clean = String(url).split('?')[0];
    const parts = clean.split('/');
    return decodeURIComponent(parts[parts.length - 1] || 'Resume.pdf');
  } catch {
    return 'Resume Document';
  }
}

export default function ApplicantDetailsView() {
  const {
    selectedJob,
    selectedJobApplication,
    jobApplicantsReturnView,
    updateJobApplicationStage,
    navigateTo,
    showToast,
  } = useApp();

  const [loadedProfile, setLoadedProfile] = useState({ userId: null, data: null });
  const [stageValue, setStageValue] = useState(
    selectedJobApplication?.stage || selectedJobApplication?.status || 'Applied'
  );
  const [reviewerNotes, setReviewerNotes] = useState(
    selectedJobApplication?.reviewer_notes || selectedJobApplication?.reviewerNotes || ''
  );
  const [isUpdatingStage, setIsUpdatingStage] = useState(false);

  const applicantUserId =
    selectedJobApplication?.applicant_id ||
    selectedJobApplication?.user_id ||
    selectedJobApplication?.applicantId ||
    null;

  const profile =
    applicantUserId && loadedProfile.userId === String(applicantUserId)
      ? loadedProfile.data
      : null;
  const isProfileLoading =
    Boolean(applicantUserId) && loadedProfile.userId !== String(applicantUserId);

  useEffect(() => {
    let isMounted = true;
    if (!applicantUserId) {
      return () => {
        isMounted = false;
      };
    }

    const targetId = String(applicantUserId);
    jobsApi
      .getApplicantProfile(targetId)
      .then((data) => {
        if (isMounted) setLoadedProfile({ userId: targetId, data: data || null });
      })
      .catch(() => {
        if (isMounted) setLoadedProfile({ userId: targetId, data: null });
      });

    return () => {
      isMounted = false;
    };
  }, [applicantUserId]);

  const handleBackToList = () => {
    navigateTo(jobApplicantsReturnView || 'jobApplicants');
  };

  if (!selectedJobApplication) {
    return (
      <section className="app-view active" id="viewApplicantDetails">
        <div style={{ padding: '48px 24px', textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '20px', color: 'var(--text-primary)' }}>
            No applicant selected
          </h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '14px' }}>
            Select a candidate from the job&apos;s Applicants List to inspect their full details.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <button type="button" className="btn-secondary" onClick={handleBackToList}>
              Back to Applicants List
            </button>
            <button type="button" className="btn-primary" onClick={() => navigateTo('careers')}>
              Back to Careers
            </button>
          </div>
        </div>
      </section>
    );
  }

  const app = selectedJobApplication;
  const jobTitle = app.job_title || selectedJob?.title || 'Job Position';
  const candidateName =
    app.full_name || profile?.full_name || app.user_name || app.name || 'Candidate';
  const email = app.email || app.user_email || profile?.email || '';
  const phone = app.phone || profile?.phone || '';
  const resumeUrl = app.resume_url || app.resumeUrl || '';
  const coverLetter = app.cover_letter || app.coverLetter || '';
  const portfolioUrl = app.portfolio_url || app.portfolioUrl || '';
  const accommodationNotes = app.accommodation_notes || app.accommodationNotes || '';
  const disabilityType = app.disability_type || profile?.disability_type || '';
  const currentStage = app.stage || app.status || 'Applied';
  const appliedDate = formatCareerDate(app.created_at || app.appliedAt || app.appliedDate);

  const locationParts = [
    profile?.city || app.city,
    profile?.district || app.district,
    profile?.state || app.state,
    profile?.country || app.country,
  ].filter((part) => Boolean(part && String(part).trim()));
  const locationText = locationParts.join(', ');

  const educationList = parseEducationList(profile?.education ?? app.education);
  const skillsList = Array.isArray(profile?.skills)
    ? profile.skills
    : Array.isArray(app.skills)
      ? app.skills
      : [];
  const languagesList = Array.isArray(profile?.languages) ? profile.languages : [];
  const socialLinks =
    profile?.social_links && typeof profile.social_links === 'object'
      ? Object.entries(profile.social_links).filter(([, val]) => Boolean(val && String(val).trim()))
      : [];

  const handleSaveStage = async () => {
    const targetJobId = app.job_id || app.jobId || selectedJob?.id;
    if (!targetJobId || !app.id) return;
    setIsUpdatingStage(true);
    try {
      await updateJobApplicationStage(targetJobId, app.id, stageValue, reviewerNotes);
      showToast(`Application updated to "${stageValue}"`, 'success');
    } catch {
      showToast('Failed to update application stage', 'error');
    } finally {
      setIsUpdatingStage(false);
    }
  };

  const badgeStyle = getStageBadgeStyle(currentStage);

  const cardStyle = {
    background: 'var(--bg-card, #FFFFFF)',
    border: '1px solid var(--border-default)',
    borderRadius: '14px',
    padding: '20px 22px',
    boxShadow: '0 1px 2px rgba(16, 24, 40, 0.04)',
  };

  return (
    <section className="app-view active" id="viewApplicantDetails" style={{ paddingBottom: '60px' }}>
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
          <span className="breadcrumb-link" onClick={handleBackToList}>
            {jobTitle} — Applicants
          </span>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-current">{candidateName}</span>
        </nav>

        {/* 2. Top Header Toolbar */}
        <header className="event-header-top">
          <div className="event-title-cluster">
            <button
              type="button"
              className="btn-back-circle"
              id="btnBackToApplicantsList"
              onClick={handleBackToList}
              title="Back to Applicants List"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <div className="event-heading-text">
              <div className="event-main-title" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span>Applicant Details</span>
                <span
                  style={{
                    ...badgeStyle,
                    fontSize: '12px',
                    padding: '2px 10px',
                    borderRadius: '9999px',
                    fontWeight: 600,
                  }}
                >
                  ● {currentStage}
                </span>
              </div>
              <p className="event-sub-desc">
                Applied for <strong>{jobTitle}</strong> · Submitted {appliedDate}
              </p>
            </div>
          </div>

          <div className="event-header-actions-group">
            <button
              type="button"
              className="btn-header-action secondary"
              onClick={handleBackToList}
            >
              <span>Applicants List</span>
            </button>
            <button
              type="button"
              className="btn-header-action secondary"
              onClick={() => navigateTo('careers')}
            >
              <span>All Careers</span>
            </button>
          </div>
        </header>

        {/* 3. Hero Candidate Identity Card */}
        <div
          style={{
            ...cardStyle,
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
            <img
              src={getUserAvatar({ avatar: app.avatar_url || profile?.avatar_url || app.avatar })}
              alt={candidateName}
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid #EDE9FE',
              }}
            />
            <div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {candidateName}
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                Position: <strong style={{ color: '#6336EB' }}>{jobTitle}</strong>
                {selectedJob?.dept ? ` · ${selectedJob.dept}` : ''}
                {profile?.username ? ` · @${profile.username}` : ''}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-tertiary)' }}>
                Application ID: {app.id}
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <select
              aria-label="Application stage"
              value={stageValue}
              onChange={(e) => setStageValue(e.target.value)}
              style={{
                height: '36px',
                padding: '0 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-default)',
                background: '#FFFFFF',
                color: 'var(--text-primary)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              {APPLICATION_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-primary"
              disabled={isUpdatingStage}
              onClick={handleSaveStage}
              style={{ height: '36px', padding: '0 16px', fontSize: '13px', fontWeight: 600 }}
            >
              {isUpdatingStage ? 'Updating...' : 'Update Stage'}
            </button>
          </div>
        </div>

        {/* 4. Core Applicant Information Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '14px',
            marginBottom: '20px',
          }}
        >
          <div style={cardStyle}>
            <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
              Applied Position
            </span>
            <span style={{ fontSize: '14.5px', fontWeight: 600, color: '#6336EB' }}>
              {jobTitle}
            </span>
          </div>

          <div style={cardStyle}>
            <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
              Email Address
            </span>
            <span style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)', wordBreak: 'break-word' }}>
              {email || 'Not provided'}
            </span>
          </div>

          <div style={cardStyle}>
            <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
              Phone Number
            </span>
            <span style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {phone || 'Not provided'}
            </span>
          </div>

          <div style={cardStyle}>
            <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
              Location
            </span>
            <span style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {isProfileLoading && !locationText ? 'Loading...' : (locationText || 'Not provided')}
            </span>
          </div>
        </div>

        {/* 5. Two-Column Section: Resume & Education */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
            gap: '16px',
            marginBottom: '20px',
          }}
        >
          {/* Resume Card */}
          <div style={cardStyle}>
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Resume / CV
            </h3>
            {resumeUrl ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: '#F9FAFB',
                  border: '1px solid var(--border-default)',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                    {getResumeLabel(resumeUrl)}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                    Uploaded with application
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <a
                    href={resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    style={{
                      height: '32px',
                      padding: '0 12px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      textDecoration: 'none',
                      color: '#6336EB',
                      borderColor: '#D9D6FE',
                      background: '#F4F3FF',
                    }}
                  >
                    <span>Open Resume</span>
                  </a>
                  <a
                    href={resumeUrl}
                    download={getResumeLabel(resumeUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    style={{
                      height: '32px',
                      padding: '0 12px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      textDecoration: 'none',
                    }}
                  >
                    <span>Download</span>
                  </a>
                </div>
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-tertiary)' }}>
                No resume uploaded by candidate.
              </p>
            )}

            {portfolioUrl && (
              <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-default)' }}>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                  Portfolio / External Link
                </span>
                <a
                  href={portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: '13.5px', fontWeight: 600, color: '#6336EB', wordBreak: 'break-all' }}
                >
                  {portfolioUrl}
                </a>
              </div>
            )}
          </div>

          {/* Education Card */}
          <div style={cardStyle}>
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Education
            </h3>
            {isProfileLoading && educationList.length === 0 ? (
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-tertiary)' }}>
                Loading education details...
              </p>
            ) : educationList.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {educationList.map((edu, idx) => {
                  const title = [edu.degree, edu.fieldOfStudy || edu.field]
                    .filter(Boolean)
                    .join(' · ');
                  const years =
                    edu.startYear || edu.endYear || edu.year
                      ? `${edu.startYear || ''}${edu.startYear && edu.endYear ? ' – ' : ''}${edu.endYear || edu.year || ''}`
                      : '';
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '10px',
                        background: '#F9FAFB',
                        border: '1px solid var(--border-default)',
                      }}
                    >
                      <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {title || edu.institution || 'Education Entry'}
                      </div>
                      {edu.institution && (
                        <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {edu.institution}
                        </div>
                      )}
                      {years && (
                        <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                          {years}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-tertiary)' }}>
                No education details provided in candidate profile.
              </p>
            )}
          </div>
        </div>

        {/* 6. Cover Letter, Accessibility / Accommodation Notes & Candidate Profile */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
            gap: '16px',
            marginBottom: '20px',
          }}
        >
          <div style={cardStyle}>
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Application Submission Details
            </h3>

            <div style={{ marginBottom: '14px' }}>
              <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                Cover Letter
              </span>
              <p style={{ margin: 0, fontSize: '13.5px', color: coverLetter ? 'var(--text-primary)' : 'var(--text-tertiary)', whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
                {coverLetter || 'No cover letter submitted.'}
              </p>
            </div>

            {(accommodationNotes || disabilityType) && (
              <div style={{ paddingTop: '14px', borderTop: '1px solid var(--border-default)' }}>
                {disabilityType && (
                  <div style={{ marginBottom: '10px' }}>
                    <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                      Accessibility / Disability Profile
                    </span>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {disabilityType}
                    </span>
                  </div>
                )}
                {accommodationNotes && (
                  <div>
                    <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                      Accommodation Notes
                    </span>
                    <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                      {accommodationNotes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div style={cardStyle}>
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Candidate Profile &amp; Reviewer Notes
            </h3>

            {profile?.bio && (
              <div style={{ marginBottom: '14px' }}>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                  About / Bio
                </span>
                <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                  {profile.bio}
                </p>
              </div>
            )}

            {skillsList.length > 0 && (
              <div style={{ marginBottom: '14px' }}>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '6px' }}>
                  Skills
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {skillsList.map((skill, idx) => (
                    <span
                      key={idx}
                      style={{
                        background: '#F4F3FF',
                        color: '#5925DC',
                        border: '1px solid #E9D7FE',
                        fontSize: '12px',
                        fontWeight: 600,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {languagesList.length > 0 && (
              <div style={{ marginBottom: '14px' }}>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                  Languages
                </span>
                <span style={{ fontSize: '13.5px', color: 'var(--text-primary)' }}>
                  {languagesList.join(', ')}
                </span>
              </div>
            )}

            {socialLinks.length > 0 && (
              <div style={{ marginBottom: '14px' }}>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                  Social &amp; Profile Links
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {socialLinks.map(([label, href]) => (
                    <a
                      key={label}
                      href={String(href)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: '13px', color: '#6336EB', fontWeight: 500, wordBreak: 'break-all' }}
                    >
                      {label}: {String(href)}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div style={{ paddingTop: profile?.bio || skillsList.length > 0 || languagesList.length > 0 ? '14px' : 0, borderTop: profile?.bio || skillsList.length > 0 || languagesList.length > 0 ? '1px solid var(--border-default)' : 'none' }}>
              <label htmlFor="applicantReviewerNotes" style={{ display: 'block', fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '6px' }}>
                Reviewer Notes
              </label>
              <textarea
                id="applicantReviewerNotes"
                rows={3}
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                placeholder="Add internal evaluation or interview feedback..."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-default)',
                  background: '#FFFFFF',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
