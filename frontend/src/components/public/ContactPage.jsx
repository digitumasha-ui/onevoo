import React, { useState } from 'react';
import SEOHead from '../../seo/components/SEOHead.jsx';
import Breadcrumbs from '../../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../../seo/data/pageMetadata.js';
import { trackEvent } from '../../utils/analytics.js';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', inquiryType: 'brand', message: '' });
  const [status, setStatus] = useState({ submitting: false, sent: false, error: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setStatus({ submitting: false, sent: false, error: 'Please complete all required fields.' });
      return;
    }

    setStatus({ submitting: true, sent: false, error: '' });
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not submit inquiry.');
      }
      trackEvent('contact_inquiry_submitted', { inquiry_type: form.inquiryType });
      setStatus({ submitting: false, sent: true, error: '' });
      setForm({ name: '', email: '', inquiryType: 'brand', message: '' });
    } catch (err) {
      setStatus({ submitting: false, sent: false, error: err.message || 'Submission failed.' });
    }
  };

  return (
    <main className="sec wrap" style={{ paddingTop: '110px', paddingBottom: '80px', maxWidth: '720px' }}>
      <SEOHead
        title={PAGE_METADATA.contact.title}
        description={PAGE_METADATA.contact.description}
        path={PAGE_METADATA.contact.path}
      />

      <Breadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ]}
      />

      <header style={{ marginBottom: '28px' }}>
        <span className="tech-label-mono">CONTACT &amp; PARTNERSHIPS</span>
        <h1 className="disp-title-h1" style={{ margin: '10px 0 12px' }}>
          GET IN <em>TOUCH</em> WITH ONEVOO
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', lineHeight: 1.6 }}>
          Reach out for brand campaign inquiries, creator onboarding help, or content moderation and copyright requests.
        </p>
      </header>

      <div className="satin-card" style={{ padding: '28px', borderRadius: '20px' }}>
        {status.sent ? (
          <div>
            <h2 style={{ color: 'var(--accent-green, #10b981)', marginBottom: '8px' }}>Inquiry Received</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
              Thank you for contacting Onevoo. Our team will review your message and respond shortly.
            </p>
            <button type="button" className="btn btn-ghost" onClick={() => setStatus({ submitting: false, sent: false, error: '' })}>
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label htmlFor="contact-name" className="mono" style={{ display: 'block', fontSize: '11px', marginBottom: '6px' }}>
                FULL NAME *
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
                style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--satin-border)', color: 'var(--paper-soft)' }}
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="mono" style={{ display: 'block', fontSize: '11px', marginBottom: '6px' }}>
                WORK OR CREATOR EMAIL *
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@company.com"
                style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--satin-border)', color: 'var(--paper-soft)' }}
              />
            </div>

            <div>
              <label htmlFor="contact-type" className="mono" style={{ display: 'block', fontSize: '11px', marginBottom: '6px' }}>
                INQUIRY TYPE
              </label>
              <select
                id="contact-type"
                value={form.inquiryType}
                onChange={(e) => setForm({ ...form, inquiryType: e.target.value })}
                style={{ width: '100%', padding: '12px', borderRadius: '10px', background: '#0e0e16', border: '1px solid var(--satin-border)', color: 'var(--paper-soft)' }}
              >
                <option value="brand">Brand Collaboration / Campaign</option>
                <option value="creator">Creator Onboarding / Support</option>
                <option value="moderation">Content Report / Copyright</option>
                <option value="general">General Partnership</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="mono" style={{ display: 'block', fontSize: '11px', marginBottom: '6px' }}>
                MESSAGE *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us about your campaign, channel, or question..."
                style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--satin-border)', color: 'var(--paper-soft)' }}
              />
            </div>

            {status.error && (
              <div style={{ color: '#f87171', fontSize: '13px' }}>{status.error}</div>
            )}

            <button type="submit" disabled={status.submitting} className="btn btn-solid">
              {status.submitting ? 'Sending...' : 'Send Inquiry'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
