import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import needsApi from '../api/needsApi';

const SUPPORT_METHODS = [
  { key: 'PRODUCT', label: 'Product Donation' },
  { key: 'QUANTITY', label: 'Quantity Commitment' },
  { key: 'FINANCIAL', label: 'Financial Assistance (Optional)' },
  { key: 'VOLUNTEER', label: 'Volunteer Support' },
  { key: 'SERVICE', label: 'Service / Accessibility Support' },
  { key: 'INTEREST', label: 'Express Interest' },
];

export default function CreateNeedView() {
  const { editingNeed, addNeed, updateNeed, navigateTo, hasPermission, showToast, orgProfile, currentUser } = useApp();
  const [categories, setCategories] = useState([]);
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
      <div className="kn-card" style={{ padding: 32, textAlign: 'center' }}>
        <h2>Access Denied</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Your organization category is not permitted to create Needs.</p>
        <button className="kn-btn kn-btn-primary" onClick={() => navigateTo('dashboard')}>Back to Dashboard</button>
      </div>
    );
  }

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
    <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>{editingNeed ? 'Edit Support Need' : 'Create Support Need'}</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
            Save as Draft anytime or submit for Admin review. Needs appear publicly only after Admin Approval and Publishing.
          </p>
        </div>
        <button type="button" className="kn-btn kn-btn-outline" onClick={() => navigateTo('needs')}>Cancel</button>
      </div>

      {uploadProgress.active && (
        <div className="kn-card" style={{ padding: '12px 16px', background: '#FAF5FF', border: '1px solid #DDD6FE' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
            <span>{uploadProgress.label}</span>
            <span>{uploadProgress.percent}%</span>
          </div>
          <div style={{ height: 6, borderRadius: 99, background: '#EDE9FE', overflow: 'hidden' }}>
            <div style={{ width: `${uploadProgress.percent}%`, height: '100%', background: 'var(--primary)' }} />
          </div>
        </div>
      )}

      <div className="kn-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label className="kn-label">Need Title *</label>
          <input className="kn-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., 25 Folding Wheelchairs for Rural Mobility Camp" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <div>
            <label className="kn-label">Need Category *</label>
            <select
              className="kn-input"
              value={form.categoryId}
              onChange={(e) => {
                const cat = categories.find((c) => c.id === e.target.value);
                setForm({ ...form, categoryId: e.target.value, needType: cat?.name || form.needType });
              }}
            >
              {categories.length === 0 && <option value="">Loading categories...</option>}
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="kn-label">Priority *</label>
            <select className="kn-input" value={form.urgencyLevel} onChange={(e) => setForm({ ...form, urgencyLevel: e.target.value })}>
              {['Low', 'Medium', 'High', 'Critical'].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="kn-label">Short Description * (Summary shown on cards)</label>
          <input className="kn-input" maxLength={280} value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} placeholder="Concise 1-2 line summary of the urgent requirement..." />
        </div>

        <div>
          <label className="kn-label">Detailed Description *</label>
          <textarea className="kn-input" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Explain full context, beneficiary impact, and delivery/coordination instructions..." />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          <div>
            <label className="kn-label">Number of Beneficiaries</label>
            <input type="number" min="1" className="kn-input" value={form.beneficiariesCount} onChange={(e) => setForm({ ...form, beneficiariesCount: e.target.value })} placeholder="e.g., 45" />
          </div>
          <div>
            <label className="kn-label">Required Quantity *</label>
            <input type="number" min="1" className="kn-input" value={form.quantityNeeded} onChange={(e) => setForm({ ...form, quantityNeeded: e.target.value })} />
          </div>
          <div>
            <label className="kn-label">Unit *</label>
            <input className="kn-input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="wheelchairs, kits, hours" />
          </div>
          <div>
            <label className="kn-label">Estimated Budget (₹ Optional)</label>
            <input type="number" min="0" className="kn-input" value={form.estimatedAmount} onChange={(e) => setForm({ ...form, estimatedAmount: e.target.value })} placeholder="e.g., 125000" />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <div>
            <label className="kn-label">Required Resources (comma-separated)</label>
            <input className="kn-input" value={form.requiredItemsText} onChange={(e) => setForm({ ...form, requiredItemsText: e.target.value })} placeholder="Foldable frame, Safety brakes, Cushions" />
          </div>
          <div>
            <label className="kn-label">Required Completion Date</label>
            <input type="date" className="kn-input" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div>
            <label className="kn-label">Beneficiary Group</label>
            <input className="kn-input" value={form.targetBeneficiaries} onChange={(e) => setForm({ ...form, targetBeneficiaries: e.target.value })} placeholder="Students with visual impairment" />
          </div>
          <div>
            <label className="kn-label">City</label>
            <input className="kn-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div>
            <label className="kn-label">State</label>
            <input className="kn-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
        </div>

        <div>
          <label className="kn-label">Full Location / Delivery Address</label>
          <input className="kn-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Full address for drop-off or volunteer reporting" />
        </div>

        {/* Contact Information */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div>
            <label className="kn-label">Coordinator Name</label>
            <input className="kn-input" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
          </div>
          <div>
            <label className="kn-label">Contact Phone</label>
            <input className="kn-input" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
          </div>
          <div>
            <label className="kn-label">Contact Email</label>
            <input type="email" className="kn-input" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
          </div>
        </div>

        <div>
          <label className="kn-label">Additional Requirements</label>
          <textarea className="kn-input" rows={2} value={form.additionalRequirements} onChange={(e) => setForm({ ...form, additionalRequirements: e.target.value })} placeholder="Any accessibility, certification, or delivery scheduling notes..." />
        </div>

        {/* Supporting Images (GCS Upload + Preview) */}
        <div>
          <label className="kn-label">Supporting Images (Max 5 MB each)</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
            {form.supportingImages.map((url, idx) => (
              <div key={url + idx} style={{ position: 'relative', width: 92, height: 74, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                <img src={url} alt="Supporting" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, supportingImages: p.supportingImages.filter((_, i) => i !== idx) }))}
                  style={{ position: 'absolute', top: 2, right: 2, width: 20, height: 20, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.65)', color: '#fff', cursor: 'pointer', fontSize: 12 }}
                >
                  ×
                </button>
              </div>
            ))}
            <label className="kn-btn kn-btn-outline" style={{ cursor: 'pointer', fontSize: 12 }}>
              + Upload Image
              <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
            </label>
          </div>
        </div>

        {/* Supporting PDF Documents */}
        <div>
          <label className="kn-label">Supporting Documents (PDF, Max 10 MB)</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
            {form.supportingDocuments.map((url, idx) => (
              <div key={url + idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 8, background: '#F8FAFC', border: '1px solid var(--border-color)', fontSize: 12.5 }}>
                <a href={url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600 }}>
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
            <label className="kn-btn kn-btn-outline" style={{ cursor: 'pointer', fontSize: 12, alignSelf: 'flex-start' }}>
              + Upload PDF Document
              <input type="file" accept="application/pdf,.pdf" onChange={handlePdfUpload} style={{ display: 'none' }} />
            </label>
          </div>
        </div>

        <div>
          <label className="kn-label">Accepted Response / Support Methods *</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
            {SUPPORT_METHODS.map((m) => {
              const active = form.supportMethods.includes(m.key);
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => toggleMethod(m.key)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 999,
                    border: active ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                    background: active ? '#EDE9FE' : '#fff',
                    color: active ? 'var(--primary)' : 'var(--text-primary)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {active ? '✓ ' : ''}{m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 8 }}>
          <button type="button" disabled={isSaving || uploadProgress.active} className="kn-btn kn-btn-outline" onClick={() => handleSave(false)}>
            Save as Draft
          </button>
          <button type="button" disabled={isSaving || uploadProgress.active} className="kn-btn kn-btn-primary" onClick={() => handleSave(true)}>
            {isSaving ? 'Submitting...' : 'Save & Submit for Approval'}
          </button>
        </div>
      </div>
    </div>
  );
}
