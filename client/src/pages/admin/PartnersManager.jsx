import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { HiPlus, HiPencilSquare, HiTrash, HiXMark } from 'react-icons/hi2';
import Marquee from '../../components/shared/Marquee.jsx';
import MultiImageUploadField from '../../components/admin/MultiImageUploadField.jsx';
import { notify } from '../../components/shared/toastService.js';
import {
  adminFetchPartners,
  adminCreatePartner,
  adminUpdatePartner,
  adminDeletePartner,
} from '../../api/services';

export default function PartnersManager() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Form State
  const [name, setName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [order, setOrder] = useState(0);
  const [logos, setLogos] = useState([]);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-partners'],
    queryFn: adminFetchPartners,
  });

  const partners = data?.data || [];

  const allMarqueeLogos = partners.flatMap((p) => {
    const list = p.logos && p.logos.length > 0 ? p.logos : (p.logo ? [p.logo] : []);
    return list.map((url, idx) => ({ id: `${p._id}-${idx}`, url, partnerName: p.name }));
  });

  const openModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setName(item.name || '');
      setWebsiteUrl(item.url || '');
      setOrder(item.order ?? 0);
      const existing = item.logos && item.logos.length > 0 ? item.logos : (item.logo ? [item.logo] : []);
      setLogos(existing);
    } else {
      setEditingItem(null);
      setName('');
      setWebsiteUrl('');
      setOrder(0);
      setLogos([]);
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingItem(null);
  };

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }) => (id ? adminUpdatePartner(id, payload) : adminCreatePartner(payload)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-stats'] });
      notify(editingItem ? 'Partner updated successfully.' : 'Partner added successfully.', 'success');
      closeModal();
    },
    onError: (err) => {
      notify(err.response?.data?.message || 'Failed to save partner.', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: adminDeletePartner,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-partners'] });
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-stats'] });
      notify('Partner deleted.', 'success');
      setDeleteConfirm(null);
    },
    onError: (err) => {
      notify(err.response?.data?.message || 'Failed to delete partner.', 'error');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      url: websiteUrl.trim(),
      order: order === '' ? 0 : Number(order),
      logos,
      logo: logos[0] || '',
    };
    saveMutation.mutate({ id: editingItem?._id, payload });
  };

  return (
    <div className="partners-manager">
      {/* HEADER SECTION */}
      <div className="admin-page-header">
        <div>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Partners & Client Logos</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Manage client logos for the continuous scrolling marquee.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => openModal()}>
          <HiPlus /> Add New Partner
        </button>
      </div>

      {/* LIVE MARQUEE PREVIEW */}
      <div className="partner-marquee-preview-card glass-card-light">
        <div className="partner-marquee-preview-header">
          <span className="badge badge-accent">Live Homepage Marquee Preview</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{allMarqueeLogos.length} logos looping</span>
        </div>
        <div className="partner-marquee-container">
          {allMarqueeLogos.length > 0 ? (
            <Marquee speed={35} blendMode className="partners-marquee">
              {allMarqueeLogos.map((item) => (
                <div key={item.id} className="partner-marquee-item" title={item.partnerName}>
                  <img src={item.url} alt={item.partnerName} style={{ height: '48px', objectFit: 'contain' }} />
                </div>
              ))}
            </Marquee>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.875rem', padding: '0.5rem' }}>
              No logos uploaded yet.
            </div>
          )}
        </div>
      </div>

      {/* CRUD TABLE */}
      <div className="admin-table-wrapper glass-card-light">
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <div className="spinner spinner-lg" />
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: '150px' }}>Logos</th>
                  <th>Name</th>
                  <th>URL</th>
                  <th style={{ width: '80px' }}>Order</th>
                  <th style={{ width: '120px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {partners.length > 0 ? partners.map((partner) => {
                  const partnerLogos = partner.logos && partner.logos.length > 0 ? partner.logos : (partner.logo ? [partner.logo] : []);
                  return (
                    <tr key={partner._id}>
                      <td>
                        <div className="partner-table-logos">
                          {partnerLogos.slice(0, 3).map((url, i) => (
                            <img key={i} src={url} alt="" className="partner-table-logo-thumb" />
                          ))}
                          {partnerLogos.length > 3 && (
                            <span className="partner-table-logo-more">+{partnerLogos.length - 3}</span>
                          )}
                          {partnerLogos.length === 0 && <span style={{ color: 'var(--color-text-muted)' }}>–</span>}
                        </div>
                      </td>
                      <td style={{ fontWeight: 500 }}>{partner.name}</td>
                      <td>
                        {partner.url ? (
                          <a href={partner.url} target="_blank" rel="noreferrer" className="partner-external-link">
                            {partner.url}
                          </a>
                        ) : (
                          <span style={{ color: 'var(--color-text-muted)' }}>–</span>
                        )}
                      </td>
                      <td>{partner.order}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openModal(partner)} title="Edit" aria-label={`Edit ${partner.name}`}>
                            <HiPencilSquare />
                          </button>
                          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => setDeleteConfirm(partner)} title="Delete" aria-label={`Delete ${partner.name}`}>
                            <HiTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                      No partners found. Create one to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={closeModal} data-lenis-prevent>
          <div className="modal-content glass-card-light" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.125rem', margin: 0 }}>{editingItem ? 'Edit Partner' : 'Add New Partner'}</h3>
              <button className="btn btn-ghost btn-sm" onClick={closeModal} aria-label="Close"><HiXMark /></button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="partner-name">
                  Partner Name <span style={{ color: 'var(--color-danger)' }}>*</span>
                </label>
                <input
                  id="partner-name"
                  type="text"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g. Thermo Fisher"
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div className="form-group" style={{ flex: 2 }}>
                  <label className="form-label" htmlFor="partner-url">Website URL</label>
                  <input
                    id="partner-url"
                    type="url"
                    className="form-input"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label" htmlFor="partner-order">Sort Order</label>
                  <input
                    id="partner-order"
                    type="number"
                    className="form-input"
                    value={order}
                    onChange={(e) => setOrder(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              <MultiImageUploadField
                label="Partner Logos"
                values={logos}
                onChange={setLogos}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={saveMutation.isPending}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? 'Saving...' : 'Save Partner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirm && (
        <div className="modal-backdrop" onClick={() => setDeleteConfirm(null)} data-lenis-prevent>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '1.125rem', marginBottom: '0.75rem' }}>Confirm Delete</h3>
            <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
              Are you sure you want to delete <strong>"{deleteConfirm.name}"</strong>? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button
                className="btn btn-danger"
                onClick={() => deleteMutation.mutate(deleteConfirm._id)}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
