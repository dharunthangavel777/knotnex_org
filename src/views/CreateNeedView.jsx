import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import BackButton from '../components/common/BackButton';
import needsApi from '../api/needsApi';
import '../styles/needs.css';

const SUPPORT_METHODS = [
  { key: 'PRODUCT', label: 'Product Donation' },
  { key: 'QUANTITY', label: 'Quantity Commitment' },
  { key: 'FINANCIAL', label: 'Financial Assistance (Optional)' },
  { key: 'VOLUNTEER', label: 'Volunteer Support' },
  { key: 'SERVICE', label: 'Service / Accessibility Support' },
  { key: 'INTEREST', label: 'Express Interest' },
];

const TEST_NEED_PRESETS = [
  {
    title: '25 Folding Wheelchairs for Rural Mobility Camp',
    categoryHint: 'Assistive Devices',
    urgencyLevel: 'High',
    shortDescription: 'Providing lightweight foldable wheelchairs for 25 persons with locomotor disabilities in Coimbatore rural blocks.',
    description:
      'Our community rehabilitation team is organizing a 2-day mobility aid distribution camp across 4 rural blocks. We require 25 durable, foldable wheelchairs with safety brakes and cushioned seating, along with volunteer physiotherapists for fitting and orientation.',
    beneficiariesCount: '25',
    quantityNeeded: '25',
    unit: 'wheelchairs',
    estimatedAmount: '185000',
    requiredItemsText: 'Foldable Wheelchair Frame, Safety Wheel Locks, Pressure Relief Cushion',
    targetBeneficiaries: 'Persons with locomotor disabilities in rural communities',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    location: 'KnotNex Community Rehab Hub, RS Puram, Coimbatore - 641002',
    contactName: 'Dr. Kavitha Raman',
    contactPhone: '+91 9876543210',
    contactEmail: 'rehab@knotnexorg.in',
    additionalRequirements: 'ISI-certified frames preferred; delivery 3 days prior to camp date.',
    supportMethods: ['PRODUCT', 'QUANTITY', 'FINANCIAL', 'VOLUNTEER'],
  },
  {
    title: 'Braille Textbooks & Tactile Learning Kits for 60 Students',
    categoryHint: 'Educational Support',
    urgencyLevel: 'Critical',
    shortDescription: 'Urgent need for Grade 6–10 Braille textbooks, Perkins Braillers, and tactile geometry kits for a special school.',
    description:
      'Ahead of the upcoming academic term, 60 students with visual impairment require updated Braille textbooks, tactile math/science kits, and audio-assisted learning devices to ensure uninterrupted inclusive classroom learning.',
    beneficiariesCount: '60',
    quantityNeeded: '60',
    unit: 'kits',
    estimatedAmount: '96000',
    requiredItemsText: 'Braille Textbooks, Tactile Geometry Kit, Stylus & Slate, Audio Recorder',
    targetBeneficiaries: 'Students with visual impairment (Grades 6–10)',
    city: 'Chennai',
    state: 'Tamil Nadu',
    location: 'LightHouse Special School Campus, Adyar, Chennai - 600020',
    contactName: 'Arvind Subramanian',
    contactPhone: '+91 9840011223',
    contactEmail: 'academics@knotnexorg.in',
    additionalRequirements: 'Grade 1 & Grade 2 Braille formats; volunteer readers also welcome.',
    supportMethods: ['PRODUCT', 'QUANTITY', 'FINANCIAL', 'SERVICE', 'INTEREST'],
  },
  {
    title: 'Sign Language Interpreters & Hearing Aids Screening Camp',
    categoryHint: 'Accessibility Support',
    urgencyLevel: 'Medium',
    shortDescription: 'Seeking certified ISL interpreters and digital hearing aid units for an inclusive employment & health drive.',
    description:
      'We are hosting a district-level accessibility screening and career readiness workshop for deaf and hard-of-hearing youth. We need 15 digital behind-the-ear hearing aids and 4 certified Indian Sign Language interpreters for two days.',
    beneficiariesCount: '80',
    quantityNeeded: '15',
    unit: 'hearing aids',
    estimatedAmount: '140000',
    requiredItemsText: 'Digital BTE Hearing Aid, Ear Mould Fitting Kit, Battery Packs',
    targetBeneficiaries: 'Deaf & hard-of-hearing youth and job seekers',
    city: 'Bengaluru',
    state: 'Karnataka',
    location: 'Inclusive Empowerment Centre, Indiranagar, Bengaluru - 560038',
    contactName: 'Meera Nair',
    contactPhone: '+91 9900112233',
    contactEmail: 'inclusion@knotnexorg.in',
    additionalRequirements: 'Audiologist verification on-site; interpreters needed 9 AM – 5 PM.',
    supportMethods: ['PRODUCT', 'VOLUNTEER', 'SERVICE', 'INTEREST'],
  },
];

export default function CreateNeedView() {
  const { editingNeed, addNeed, updateNeed, navigateTo, hasPermission, showToast, orgProfile, currentUser } = useApp();
  const [categories, setCategories] = useState([]);
  const [presetIndex, setPresetIndex] = useState(0);
  const [uploadProgress, setUploadProgress] = useState({ active: false, percent: 0, label: '' });

  const [form, setForm] = useState({
    title: editingNeed?.title || '',
    categoryId: editingNeed?.categoryId || '',
    needType: editingNeed?.needType || '',
    shortDescription: editingNeed?.shortDescription || '',
    description: editingNeed?.description || '',
    requiredItemsText: Array.isArray(editingNeed?.requiredItems) ? editingNeed.requiredItems.join(', ') : '',
    beneficiariesCount: editingNeed?.beneficiariesCount || '',
    targetBeneficiaries: editingNeed?.targetBeneficiaries || '',
    quantityNeeded: editingNeed?.quantityNeeded || 10,
    unit: editingNeed?.unit || 'units',
    estimatedAmount: editingNeed?.estimatedAmount || '',
    urgencyLevel: editingNeed?.urgencyLevel || 'High',
    city: editingNeed?.city || orgProfile?.city || '',
    state: editingNeed?.state || orgProfile?.state || '',
    location: editingNeed?.location || '',
    supportMethods: editingNeed?.supportMethods || ['PRODUCT', 'QUANTITY', 'VOLUNTEER', 'INTEREST'],
    deadline: editingNeed?.deadline ? editingNeed.deadline.slice(0, 10) : '',
    supportingImages: Array.isArray(editingNeed?.supportingImages) ? editingNeed.supportingImages : [],
    supportingDocuments: Array.isArray(editingNeed?.supportingDocuments) ? editingNeed.supportingDocuments : [],
    contactName: editingNeed?.contactInfo?.name || currentUser?.fullName || orgProfile?.name || '',
    contactPhone: editingNeed?.contactInfo?.phone || orgProfile?.contact_phone || '',
    contactEmail: editingNeed?.contactInfo?.email || orgProfile?.contact_email || '',
    additionalRequirements: editingNeed?.additionalRequirements || '',
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    needsApi.listCategories().then((list) => {
      setCategories(list);
      if (!form.categoryId && list.length > 0) {
        setForm((prev) => ({
          ...prev,
          categoryId: list[0].id,
          needType: list[0].name,
        }));
      }
    }).catch(() => {});
  }, []);

  if (!hasPermission('needs', 'canCreate')) {
    return (
      <section className="app-view active" id="viewCreateNeedDenied">
        <div className="need-form-card" style={{ maxWidth: 560, margin: '32px auto', textAlign: 'center', padding: 32 }}>
          <h2 style={{ margin: 0 }}>Access Denied</h2>
          <p style={{ color: '#64748B', margin: '8px 0 18px' }}>
            Your organization category is not permitted to create Needs.
          </p>
          <button className="btn-primary" style={{ alignSelf: 'center' }} onClick={() => navigateTo('dashboard')}>
            Back to Dashboard
          </button>
        </div>
      </section>
    );
  }

  const handleAutoFill = () => {
    const preset = TEST_NEED_PRESETS[presetIndex % TEST_NEED_PRESETS.length];
    const matchedCategory =
      categories.find((c) => c.name.toLowerCase().includes(preset.categoryHint.toLowerCase())) ||
      categories[0];

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 21);
    const deadlineIso = futureDate.toISOString().slice(0, 10);

    setForm((prev) => ({
      ...prev,
      title: preset.title,
      categoryId: matchedCategory?.id || prev.categoryId,
      needType: matchedCategory?.name || preset.categoryHint,
      urgencyLevel: preset.urgencyLevel,
      shortDescription: preset.shortDescription,
      description: preset.description,
      beneficiariesCount: preset.beneficiariesCount,
      quantityNeeded: preset.quantityNeeded,
      unit: preset.unit,
      estimatedAmount: preset.estimatedAmount,
      requiredItemsText: preset.requiredItemsText,
      deadline: deadlineIso,
      targetBeneficiaries: preset.targetBeneficiaries,
      city: preset.city,
      state: preset.state,
      location: preset.location,
      contactName: preset.contactName,
      contactPhone: preset.contactPhone,
      contactEmail: preset.contactEmail,
      additionalRequirements: preset.additionalRequirements,
      supportMethods: preset.supportMethods,
    }));

    setPresetIndex((i) => (i + 1) % TEST_NEED_PRESETS.length);
    showToast(`Auto-filled test preset: "${preset.title}"`, 'info');
  };

  const toggleMethod = (key) => {
    setForm((prev) => {
      const exists = prev.supportMethods.includes(key);
      const next = exists ? prev.supportMethods.filter((m) => m !== key) : [...prev.supportMethods, key];
      return { ...prev, supportMethods: next.length > 0 ? next : [key] };
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WebP)', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be 5 MB or smaller', 'error');
      return;
    }
    setUploadProgress({ active: true, percent: 5, label: `Uploading ${file.name}...` });
    try {
      const uploaded = await needsApi.uploadFile(file, 'image', (pct) =>
        setUploadProgress({ active: true, percent: pct, label: `Uploading ${file.name}...` })
      );
      setForm((prev) => ({ ...prev, supportingImages: [...prev.supportingImages, uploaded.url] }));
      showToast('Supporting image uploaded', 'success');
    } catch (err) {
      showToast(err.message || 'Image upload failed', 'error');
    } finally {
      setUploadProgress({ active: false, percent: 0, label: '' });
      e.target.value = '';
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      showToast('Only PDF documents are accepted for supporting documents', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('PDF document must be 10 MB or smaller', 'error');
      return;
    }
    setUploadProgress({ active: true, percent: 5, label: `Uploading ${file.name}...` });
    try {
      const uploaded = await needsApi.uploadFile(file, 'document', (pct) =>
        setUploadProgress({ active: true, percent: pct, label: `Uploading ${file.name}...` })
      );
      setForm((prev) => ({ ...prev, supportingDocuments: [...prev.supportingDocuments, uploaded.url] }));
      showToast('PDF document uploaded', 'success');
    } catch (err) {
      showToast(err.message || 'PDF upload failed', 'error');
    } finally {
      setUploadProgress({ active: false, percent: 0, label: '' });
      e.target.value = '';
    }
  };

  const handleSave = async (submitForApproval) => {
    if (!form.title.trim() || !form.shortDescription.trim() || !form.description.trim()) {
      showToast('Title, short description, and detailed description are required', 'error');
      return;
    }
    if (!form.categoryId && !form.needType) {
      showToast('Please select a Need category', 'error');
      return;
    }
    if (Number(form.quantityNeeded) < 1) {
      showToast('Required quantity must be at least 1', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const selectedCat = categories.find((c) => c.id === form.categoryId);
      const payload = {
        title: form.title.trim(),
        categoryId: form.categoryId || undefined,
        needType: selectedCat?.name || form.needType || 'Other Needs',
        shortDescription: form.shortDescription.trim(),
        description: form.description.trim(),
        requiredItems: form.requiredItemsText.split(',').map((s) => s.trim()).filter(Boolean),
        beneficiariesCount: form.beneficiariesCount ? Number(form.beneficiariesCount) : null,
        targetBeneficiaries: form.targetBeneficiaries.trim(),
        quantityNeeded: Number(form.quantityNeeded || 1),
        unit: form.unit.trim() || 'units',
        estimatedAmount: form.estimatedAmount ? Number(form.estimatedAmount) : null,
        urgencyLevel: form.urgencyLevel,
        city: form.city.trim(),
        state: form.state.trim(),
        location: form.location.trim() || [form.city, form.state].filter(Boolean).join(', '),
        supportMethods: form.supportMethods,
        deadline: form.deadline || null,
        supportingImages: form.supportingImages,
        supportingDocuments: form.supportingDocuments,
        contactInfo: {
          name: form.contactName.trim(),
          phone: form.contactPhone.trim(),
          email: form.contactEmail.trim(),
        },
        additionalRequirements: form.additionalRequirements.trim(),
        submitForApproval,
      };

      if (editingNeed) {
        await updateNeed(editingNeed.id, payload, submitForApproval);
      } else {
        await addNeed(payload);
      }
      navigateTo('needs');
    } catch (err) {
      showToast(err.message || 'Failed to save need', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="app-view active" id="viewCreateNeed" style={{ paddingBottom: 32 }}>
      <div className="need-form-shell">
        {/* Top Bar: Back */}
        <div className="need-form-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BackButton onClick={() => navigateTo('needs')} />
            {editingNeed && (
              <span style={{ fontSize: 12.5, fontWeight: 600, color: '#6336EB', background: 'rgba(99, 54, 235, 0.08)', padding: '5px 12px', borderRadius: 20 }}>
                Editing Need
              </span>
            )}
          </div>
        </div>

        {/* Page Header */}
        <header className="content-header" style={{ marginBottom: 0 }}>
          <div className="header-title-group">
            <div className="header-icon-box">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </div>
            <div className="header-text-group">
              <h1 className="page-title">{editingNeed ? 'Edit Support Need' : 'Create Support Need'}</h1>
              <p className="page-subtitle">
                Save as Draft anytime or submit for Admin review. Needs appear publicly only after Admin Approval and Publishing.
              </p>
            </div>
          </div>
        </header>

        {uploadProgress.active && (
          <div className="need-form-card" style={{ padding: '12px 16px', background: '#FAF5FF', borderColor: '#DDD6FE' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
              <span>{uploadProgress.label}</span>
              <span>{uploadProgress.percent}%</span>
            </div>
            <div style={{ height: 6, borderRadius: 99, background: '#EDE9FE', overflow: 'hidden' }}>
              <div style={{ width: `${uploadProgress.percent}%`, height: '100%', background: '#6336EB' }} />
            </div>
          </div>
        )}

        {/* Main Form Card */}
        <div className="need-form-card">
          <h3 className="need-form-section-title">1. Core Need Details</h3>

          <div className="need-field">
            <label className="need-label">Need Title *</label>
            <input
              className="need-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., 25 Folding Wheelchairs for Rural Mobility Camp"
            />
          </div>

          <div className="need-grid-2">
            <div className="need-field">
              <label className="need-label">Need Category *</label>
              <select
                className="need-select"
                value={form.categoryId}
                onChange={(e) => {
                  const cat = categories.find((c) => c.id === e.target.value);
                  setForm({ ...form, categoryId: e.target.value, needType: cat?.name || form.needType });
                }}
              >
                {categories.length === 0 && <option value="">Loading categories...</option>}
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="need-field">
              <label className="need-label">Priority *</label>
              <select
                className="need-select"
                value={form.urgencyLevel}
                onChange={(e) => setForm({ ...form, urgencyLevel: e.target.value })}
              >
                {['Low', 'Medium', 'High', 'Critical'].map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="need-field">
            <label className="need-label">Short Description * (Summary shown on cards)</label>
            <input
              className="need-input"
              maxLength={280}
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              placeholder="Concise 1-2 line summary of the urgent requirement..."
            />
          </div>

          <div className="need-field">
            <label className="need-label">Detailed Description *</label>
            <textarea
              className="need-textarea"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Explain full context, beneficiary impact, and delivery/coordination instructions..."
            />
          </div>

          <h3 className="need-form-section-title" style={{ marginTop: 4 }}>2. Target Quantity &amp; Resources</h3>

          <div className="need-grid-4">
            <div className="need-field">
              <label className="need-label">Number of Beneficiaries</label>
              <input
                type="number"
                min="1"
                className="need-input"
                value={form.beneficiariesCount}
                onChange={(e) => setForm({ ...form, beneficiariesCount: e.target.value })}
                placeholder="e.g., 45"
              />
            </div>
            <div className="need-field">
              <label className="need-label">Required Quantity *</label>
              <input
                type="number"
                min="1"
                className="need-input"
                value={form.quantityNeeded}
                onChange={(e) => setForm({ ...form, quantityNeeded: e.target.value })}
              />
            </div>
            <div className="need-field">
              <label className="need-label">Unit *</label>
              <input
                className="need-input"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="wheelchairs, kits, hours"
              />
            </div>
            <div className="need-field">
              <label className="need-label">Estimated Budget (₹ Optional)</label>
              <input
                type="number"
                min="0"
                className="need-input"
                value={form.estimatedAmount}
                onChange={(e) => setForm({ ...form, estimatedAmount: e.target.value })}
                placeholder="e.g., 125000"
              />
            </div>
          </div>

          <div className="need-grid-2">
            <div className="need-field">
              <label className="need-label">Required Resources (comma-separated)</label>
              <input
                className="need-input"
                value={form.requiredItemsText}
                onChange={(e) => setForm({ ...form, requiredItemsText: e.target.value })}
                placeholder="Foldable frame, Safety brakes, Cushions"
              />
            </div>
            <div className="need-field">
              <label className="need-label">Required Completion Date</label>
              <input
                type="date"
                className="need-input"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </div>
          </div>

          <h3 className="need-form-section-title" style={{ marginTop: 4 }}>3. Beneficiaries &amp; Location</h3>

          <div className="need-grid-3">
            <div className="need-field">
              <label className="need-label">Beneficiary Group</label>
              <input
                className="need-input"
                value={form.targetBeneficiaries}
                onChange={(e) => setForm({ ...form, targetBeneficiaries: e.target.value })}
                placeholder="Students with visual impairment"
              />
            </div>
            <div className="need-field">
              <label className="need-label">City</label>
              <input
                className="need-input"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="e.g., Coimbatore"
              />
            </div>
            <div className="need-field">
              <label className="need-label">State</label>
              <input
                className="need-input"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="e.g., Tamil Nadu"
              />
            </div>
          </div>

          <div className="need-field">
            <label className="need-label">Full Location / Delivery Address</label>
            <input
              className="need-input"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Full address for drop-off or volunteer reporting"
            />
          </div>

          <h3 className="need-form-section-title" style={{ marginTop: 4 }}>4. Coordinator Contact &amp; Attachments</h3>

          <div className="need-grid-3">
            <div className="need-field">
              <label className="need-label">Coordinator Name</label>
              <input
                className="need-input"
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                placeholder="Full name"
              />
            </div>
            <div className="need-field">
              <label className="need-label">Contact Phone</label>
              <input
                className="need-input"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                placeholder="+91 9876543210"
              />
            </div>
            <div className="need-field">
              <label className="need-label">Contact Email</label>
              <input
                type="email"
                className="need-input"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                placeholder="coordinator@org.in"
              />
            </div>
          </div>

          <div className="need-field">
            <label className="need-label">Additional Requirements</label>
            <textarea
              className="need-textarea"
              rows={2}
              value={form.additionalRequirements}
              onChange={(e) => setForm({ ...form, additionalRequirements: e.target.value })}
              placeholder="Any accessibility, certification, or delivery scheduling notes..."
            />
          </div>

          <div className="need-grid-2">
            <div className="need-field">
              <label className="need-label">Supporting Images (Max 5 MB each)</label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                {form.supportingImages.map((url, idx) => (
                  <div key={url + idx} style={{ position: 'relative', width: 88, height: 70, borderRadius: 10, overflow: 'hidden', border: '1px solid #CBD5E1' }}>
                    <img src={url} alt="Supporting" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, supportingImages: p.supportingImages.filter((_, i) => i !== idx) }))}
                      style={{ position: 'absolute', top: 3, right: 3, width: 20, height: 20, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.65)', color: '#fff', cursor: 'pointer', fontSize: 12 }}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <label className="need-upload-btn">
                  <span>+ Upload Image</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                </label>
              </div>
            </div>

            <div className="need-field">
              <label className="need-label">Supporting Documents (PDF, Max 10 MB)</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {form.supportingDocuments.map((url, idx) => (
                  <div key={url + idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: 12.5 }}>
                    <a href={url} target="_blank" rel="noreferrer" style={{ color: '#6336EB', fontWeight: 600 }}>
                      Document #{idx + 1} (PDF)
                    </a>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, supportingDocuments: p.supportingDocuments.filter((_, i) => i !== idx) }))}
                      style={{ border: 'none', background: 'transparent', color: '#DC2626', cursor: 'pointer', fontWeight: 600 }}
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <label className="need-upload-btn" style={{ alignSelf: 'flex-start' }}>
                  <span>+ Upload PDF Document</span>
                  <input type="file" accept="application/pdf,.pdf" onChange={handlePdfUpload} style={{ display: 'none' }} />
                </label>
              </div>
            </div>
          </div>

          <div className="need-field">
            <label className="need-label">Accepted Response / Support Methods *</label>
            <div className="need-method-pills">
              {SUPPORT_METHODS.map((m) => {
                const active = form.supportMethods.includes(m.key);
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => toggleMethod(m.key)}
                    className={`need-method-pill ${active ? 'active' : ''}`}
                  >
                    {active ? '✓ ' : ''}{m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="need-form-footer">
            <button type="button" className="btn-secondary" onClick={() => navigateTo('needs')}>
              Cancel
            </button>
            <button
              type="button"
              disabled={isSaving || uploadProgress.active}
              className="btn-secondary"
              onClick={() => handleSave(false)}
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={isSaving || uploadProgress.active}
              className="btn-primary"
              onClick={() => handleSave(true)}
            >
              {isSaving ? 'Submitting...' : 'Save & Submit for Approval'}
            </button>
          </div>
        </div>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <button
            type="button"
            onClick={handleAutoFill}
            title="Auto fill all fields with test support need data"
            style={{
              position: 'fixed',
              bottom: '84px',
              right: '32px',
              zIndex: 9999,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '0 18px',
              height: '44px',
              borderRadius: '9999px',
              border: 'none',
              background: 'linear-gradient(135deg, #6336EB 0%, #7C3AED 100%)',
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(99, 54, 235, 0.35), 0 2px 8px rgba(0, 0, 0, 0.1)',
              fontFamily: "'Google Sans', -apple-system, BlinkMacSystemFont, sans-serif",
            }}
          >
            <span>✨</span>
            <span>Auto Fill Test Data</span>
          </button>,
          document.body
        )}
    </section>
  );
}
