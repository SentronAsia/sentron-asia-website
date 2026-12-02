import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { HiArrowLeft, HiBeaker, HiEnvelope } from 'react-icons/hi2';
import SEOHead from '../../components/shared/SEOHead.jsx';
import ScrollReveal from '../../components/shared/ScrollReveal.jsx';
import { notify } from '../../components/shared/toastService.js';
import { fetchProductBySlug, submitEnquiryForm } from '../../api/services';

function hasSpecifications(specs) {
  if (!specs || typeof specs !== 'object') return false;
  if ('columns' in specs && 'rows' in specs) {
    return Array.isArray(specs.rows) && specs.rows.length > 0;
  }
  if (Array.isArray(specs)) {
    return specs.length > 0;
  }
  return Object.keys(specs).length > 0;
}

/**
 * Renders a flexible specifications table from a MongoDB document.
 * Handles structured { columns, rows }, flat objects, arrays, and nested structures.
 */
function SpecsTable({ specs }) {
  if (!hasSpecifications(specs)) return null;

  const renderValue = (value) => {
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    if (typeof value === 'object' && value !== null) {
      return (
        <table className="specs-table">
          <tbody>
            {Object.entries(value).map(([k, v]) => (
              <tr key={k}>
                <th>{k}</th>
                <td>{renderValue(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    return value ?? '–';
  };

  // Structured table format: { columns: [...], rows: [...] }
  if ('columns' in specs && 'rows' in specs && Array.isArray(specs.rows)) {
    const columns = specs.columns || [];
    return (
      <table className="specs-table">
        {columns.length > 0 && (
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th key={idx}>{col}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {specs.rows.map((row, rIdx) => {
            if (Array.isArray(row)) {
              return (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx}>{renderValue(cell)}</td>
                  ))}
                </tr>
              );
            }
            if (row && typeof row === 'object') {
              const cells = columns.length > 0 ? columns.map((col) => row[col]) : Object.values(row);
              return (
                <tr key={rIdx}>
                  {cells.map((cell, cIdx) => (
                    <td key={cIdx}>{renderValue(cell)}</td>
                  ))}
                </tr>
              );
            }
            return (
              <tr key={rIdx}>
                <td>{String(row)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  const entries = Array.isArray(specs)
    ? specs.map((item, i) => [item.key || `Spec ${i + 1}`, item.value])
    : Object.entries(specs);

  return (
    <table className="specs-table">
      <tbody>
        {entries.map(([key, value]) => (
          <tr key={key}>
            <th>{key}</th>
            <td>{renderValue(value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function EnquiryForm({ productName }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    setErrorMsg('');
    try {
      await submitEnquiryForm({ ...form, product: productName });
      setStatus('sent');
      setForm({ name: '', email: '', phone: '', message: '' });
      notify('Product enquiry sent! Our team will respond shortly.', 'success');
    } catch (err) {
      setStatus('error');
      const msg = err.response?.data?.message || 'Failed to send. Please try again.';
      setErrorMsg(msg);
      notify(msg, 'error');
    }
  };

  return (
    <div className="enquiry-card glass-card-light">
      <form className="enquiry-form" onSubmit={handleSubmit} id="enquiry-form">
        <span className="page-header-badge" style={{ alignSelf: 'flex-start', marginBottom: 0 }}>Request a Quote</span>
        <h3>Enquire About This Product</h3>
        <p className="section-description" style={{ textAlign: 'left', marginBottom: '0.5rem', marginInline: 0 }}>
          Interested in <strong>{productName}</strong>? Fill out the form below and our team will get back to you promptly.
        </p>
        <div className="enquiry-form-grid">
          <div className="form-group">
            <label htmlFor="enquiry-name" className="form-label">Name</label>
            <input type="text" id="enquiry-name" name="name" className="form-input" required value={form.name} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="enquiry-email" className="form-label">Email</label>
            <input type="email" id="enquiry-email" name="email" className="form-input" required value={form.email} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="enquiry-phone" className="form-label">Phone</label>
            <input type="tel" id="enquiry-phone" name="phone" className="form-input" value={form.phone} onChange={handleChange} />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="enquiry-message" className="form-label">Message</label>
          <textarea id="enquiry-message" name="message" className="form-input form-textarea" required value={form.message} onChange={handleChange} />
        </div>
        <button type="submit" className="btn btn-accent btn-shimmer" disabled={status === 'sending'} id="enquiry-submit" style={{ alignSelf: 'flex-start' }}>
          <HiEnvelope /> {status === 'sending' ? 'Sending...' : 'Send Enquiry'}
        </button>
        {status === 'sent' && <p className="footer-form-success">Thank you! We'll respond shortly.</p>}
        {status === 'error' && <p className="form-error">{errorMsg}</p>}
      </form>
    </div>
  );
}

export default function ProductDetailPage() {
  const { slug } = useParams();

  const { data: product, isLoading, error } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => fetchProductBySlug(slug),
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '6rem 0' }}>
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  if (error || !product?.data) {
    return (
      <div className="section container">
        <div className="empty-state glass-card-light">
          <div className="empty-state-icon-wrap">
            <HiBeaker className="empty-state-icon" />
          </div>
          <h2 className="empty-state-title">Product Not Found</h2>
          <p className="empty-state-text">
            The product you're looking for doesn't exist or has been removed.
          </p>
          <Link to="/products" className="btn btn-accent btn-sm" style={{ marginTop: '0.5rem' }}>
            <HiArrowLeft /> Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const p = product.data;
  const showSpecs = hasSpecifications(p.specifications);

  const scrollToEnquiry = () => {
    document.getElementById('enquiry-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <SEOHead title={p.name} description={p.description?.substring(0, 160)} />

      <section className="section">
        <div className="container">
          <Link to="/products" className="product-back-link">
            <HiArrowLeft /> Back to Products
          </Link>
          <ScrollReveal>
            <div className="product-detail-grid">
              {/* Image */}
              <div className="glass-image-frame">
                {p.images?.[0] ? (
                  <img src={p.images[0]} alt={p.name} className="product-detail-image" />
                ) : (
                  <div style={{ aspectRatio: '1', display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)' }}>
                    <HiBeaker style={{ width: '3rem', height: '3rem', opacity: 0.4 }} />
                    <span>No Image Available</span>
                  </div>
                )}
              </div>

              {/* Info */}
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  {p.category?.name && (
                    <Link to={`/products/${p.category._id}`} className="badge badge-primary" style={{ textDecoration: 'none' }}>
                      {p.category.name}
                    </Link>
                  )}
                  {p.brand?.name && (
                    <span className="badge badge-accent">{p.brand.name}</span>
                  )}
                </div>
                <h1 className="product-detail-name">{p.name}</h1>
                <p className="product-detail-description">{p.description}</p>

                <button className="btn btn-accent btn-lg btn-shimmer" onClick={scrollToEnquiry}>
                  <HiEnvelope /> Enquire About This Product
                </button>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Specifications */}
      {showSpecs && (
        <section className="section-sm" style={{ background: 'var(--color-surface)', borderBlock: '1px solid var(--color-border)' }}>
          <div className="container container-narrow">
            <ScrollReveal>
              <span className="page-header-badge">Technical Data</span>
              <h2 style={{ marginBottom: '1.5rem' }}>Specifications</h2>
              <div className="glass-card-light specs-card">
                <SpecsTable specs={p.specifications} />
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* Enquiry Form */}
      <section className="section enquiry-form-wrapper">
        <div className="container container-narrow">
          <ScrollReveal>
            <EnquiryForm productName={p.name} />
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
