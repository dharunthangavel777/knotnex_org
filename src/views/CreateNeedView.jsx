import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const NEED_TYPES = [
  'Medical Support',
  'Assistive Devices',
  'Educational Supplies',
  'Food & Nutrition',
  'Mobility Equipment',
  'Financial Aid',
  'Volunteer Support',
  'Infrastructure & Accessibility Support',
];

const SUPPORT_METHODS = [
  { key: 'PRODUCT', label: 'Product Donation' },
  { key: 'QUANTITY', label: 'Quantity Commitment' },
  { key: 'FINANCIAL', label: 'Financial Contribution (Optional)' },
  { key: 'VOLUNTEER', label: 'Volunteer Support' },
  { key: 'SERVICE', label: 'Service / Installation Support' },
];

export default function CreateNeedView() {
  const { editingNeed, addNeed, updateNeed, navigateTo, hasPermission, showToast, orgProfile } = useApp();

  const [form, setForm] = useState({
    title: editingNeed?.title || '',
    description: editingNeed?.description || '',
    needType: editingNeed?.needType || NEED_TYPES[1],
    requiredItemsText: Array.isArray(editingNeed?.requiredItems) ? editingNeed.requiredItems.join(', ') : '',
    quantityNeeded: editingNeed?.quantityNeeded || 10,
    unit: editingNeed?.unit || 'units',
    estimatedAmount: editingNeed?.estimatedAmount || '',
    urgencyLevel: editingNeed?.urgencyLevel || 'High',
    targetBeneficiaries: editingNeed?.targetBeneficiaries || '',
    city: editingNeed?.city || orgProfile?.city || '',
    state: editingNeed?.state || orgProfile?.state || '',
    location: editingNeed?.location || '',
    supportMethods: editingNeed?.supportMethods || ['PRODUCT', 'QUANTITY', 'VOLUNTEER'],
    deadline: editingNeed?.deadline ? editingNeed.deadline.slice(0, 10) : '',
    supportingDocsText: Array.isArray(editingNeed?.supportingDocuments) ? editingNeed.supportingDocuments.join(', ') : '',
  });
  const [isSaving, setIsSaving] = useState(false);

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

  const handleSave = async (submitForApproval) => {
    if (!form.title.trim() || !form.description.trim()) {
      showToast('Please enter a Need title and detailed description', 'error');
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        needType: form.needType,
        requiredItems: form.requiredItemsText.split(',').map((s) => s.trim()).filter(Boolean),
        quantityNeeded: Number(form.quantityNeeded || 1),
        unit: form.unit.trim() || 'units',
        estimatedAmount: form.estimatedAmount ? Number(form.estimatedAmount) : null,
        urgencyLevel: form.urgencyLevel,
        targetBeneficiaries: form.targetBeneficiaries.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        location: form.location.trim() || [form.city, form.state].filter(Boolean).join(', '),
        supportMethods: form.supportMethods,
        deadline: form.deadline || null,
        supportingDocuments: form.supportingDocsText.split(',').map((s) => s.trim()).filter(Boolean),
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
    <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>{editingNeed ? 'Edit Need' : 'Create Support Need'}</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
            Submitted needs go through Admin Verification & Publishing before appearing on the KnotNex User App.
          </p>
        </div>
        <button type="button" className="kn-btn kn-btn-outline" onClick={() => navigateTo('needs')}>Cancel</button>
      </div>

      <div className="kn-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label className="kn-label">Need Title *</label>
          <input className="kn-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., 25 Folding Wheelchairs for Rural Mobility Camp" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <div>
            <label className="kn-label">Need Category / Type *</label>
            <select className="kn-input" value={form.needType} onChange={(e) => setForm({ ...form, needType: e.target.value })}>
              {NEED_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="kn-label">Urgency Level *</label>
            <select className="kn-input" value={form.urgencyLevel} onChange={(e) => setForm({ ...form, urgencyLevel: e.target.value })}>
              {['Low', 'Medium', 'High', 'Critical'].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="kn-label">Detailed Description *</label>
          <textarea className="kn-input" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe why this need is urgent, who benefits, and delivery instructions..." />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div>
            <label className="kn-label">Quantity Needed *</label>
            <input type="number" min="1" className="kn-input" value={form.quantityNeeded} onChange={(e) => setForm({ ...form, quantityNeeded: e.target.value })} />
          </div>
          <div>
            <label className="kn-label">Unit Label *</label>
            <input className="kn-input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="e.g., wheelchairs, kits, hours" />
          </div>
          <div>
            <label className="kn-label">Estimated Cost (₹ Optional)</label>
            <input type="number" min="0" className="kn-input" value={form.estimatedAmount} onChange={(e) => setForm({ ...form, estimatedAmount: e.target.value })} placeholder="e.g., 125000" />
          </div>
          <div>
            <label className="kn-label">Needed By / Deadline</label>
            <input type="date" className="kn-input" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          </div>
        </div>

        <div>
          <label className="kn-label">Required Items / Specifications (comma-separated)</label>
          <input className="kn-input" value={form.requiredItemsText} onChange={(e) => setForm({ ...form, requiredItemsText: e.target.value })} placeholder="Foldable steel frame, Cushioned seat, Safety brakes" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <div>
            <label className="kn-label">Target Beneficiaries / PwD Group</label>
            <input className="kn-input" value={form.targetBeneficiaries} onChange={(e) => setForm({ ...form, targetBeneficiaries: e.target.value })} placeholder="Adults & children with locomotor disabilities" />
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
          <label className="kn-label">Location / Delivery Address</label>
          <input className="kn-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Full center address for item delivery / volunteers" />
        </div>

        <div>
          <label className="kn-label">Accepted Support Methods *</label>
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

        <div>
          <label className="kn-label">Supporting Document / Proof URLs (comma-separated, optional)</label>
          <input className="kn-input" value={form.supportingDocsText} onChange={(e) => setForm({ ...form, supportingDocsText: e.target.value })} placeholder="https://..." />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 8 }}>
          <button type="button" disabled={isSaving} className="kn-btn kn-btn-outline" onClick={() => handleSave(false)}>
            Save as Draft
          </button>
          <button type="button" disabled={isSaving} className="kn-btn kn-btn-primary" onClick={() => handleSave(true)}>
            {isSaving ? 'Submitting...' : 'Save & Submit for Admin Approval'}
          </button>
        </div>
      </div>
    </div>
  );
}
