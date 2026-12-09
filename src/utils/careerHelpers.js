export const APPLICATION_STAGES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

export function formatCareerDate(dateStr) {
  if (!dateStr) return 'Recent';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getStageBadgeStyle(stage) {
  const s = String(stage || 'Applied').toLowerCase();
  if (s.includes('selected') || s.includes('hired') || s.includes('shortlist')) {
    return { background: '#ECFDF3', color: '#027A48', border: '1px solid #A6F4C5' };
  }
  if (s.includes('interview')) {
    return { background: '#EFF8FF', color: '#175CD3', border: '1px solid #B2DDFF' };
  }
  if (s.includes('reject')) {
    return { background: '#FEF3F2', color: '#B42318', border: '1px solid #FECDCA' };
  }
  if (s.includes('review')) {
    return { background: '#F4F3FF', color: '#5925DC', border: '1px solid #D9D6FE' };
  }
  return { background: '#FFFBEB', color: '#B54708', border: '1px solid #FEDF89' };
}
