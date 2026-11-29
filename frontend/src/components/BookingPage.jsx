import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SEOHead from '../seo/components/SEOHead.jsx';
import Breadcrumbs from '../seo/components/Breadcrumbs.jsx';
import { PAGE_METADATA } from '../seo/data/pageMetadata.js';

const BookingPage = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMsg('Please enter your name and email address.');
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          company: company.trim(),
          subject: 'Platform Walkthrough Request',
          message: `Walkthrough booking requested by ${name.trim()}${company.trim() ? ` (${company.trim()})` : ''}.`,
        }),
      });
      if (!res.ok) {
        throw new Error('Could not submit request.');
      }
      navigate('/booking-confirmation');
    } catch {
      setErrorMsg('Unable to submit booking right now. Please email hello@onevoo.in directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="booking-page wrap" style={{ paddingTop: '110px', paddingBottom: '80px', maxWidth: '640px' }}>
      <SEOHead
        title={PAGE_METADATA.bookDemo.title}
        description={PAGE_METADATA.bookDemo.description}
        path={PAGE_METADATA.bookDemo.path}
      />
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Book a Walkthrough', path: '/book-demo' }]} />
      <h1>Book a Platform Walkthrough</h1>
      <form className="booking-content" onSubmit={handleConfirmBooking}>
        <p className="form-success-sub">
          Share your details below to schedule a live walkthrough of Onevoo Creative OS, creator discovery, and milestone escrow workflows.
        </p>

        {errorMsg && (
          <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.35)', color: '#fda4af', fontSize: '13px' }}>
            {errorMsg}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="name">Full Name</label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Aarav Mehta"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="email">Email Address</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g., aarav@studio.in"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="company">Brand / Agency (Optional)</label>
          <input
            type="text"
            id="company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="e.g., Studio Frame India"
          />
        </div>
        <div className="form-group" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-solid" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Request Walkthrough'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </form>
    </div>
  );
};

export default BookingPage;
