import nodemailer from 'nodemailer';

/**
 * ==============================================================================
 * ONEVOO EMAIL SERVICE — PRODUCTION-READY EMAIL DELIVERY
 * ==============================================================================
 * Supports:
 *  - Custom SMTP (Host, Port, User, Pass)
 *  - Gmail (with 16-character Google App Password)
 *  - Resend SMTP (smtp.resend.com, port 465/587)
 *  - SendGrid SMTP (smtp.sendgrid.net, port 587)
 *  - Resilient Mock / Development Mode (Logs cleanly without throwing errors)
 * ==============================================================================
 */

// Email sender defaults
const DEFAULT_FROM = process.env.SMTP_FROM || process.env.EMAIL_FROM || '"Onevoo" <noreply@onevoo.in>';
const ADMIN_NOTIFICATION_EMAIL = process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'support@onevoo.in';

let transporter = null;
let isConfigured = false;

/**
 * Initialize nodemailer transporter with environment configuration
 */
export function getEmailTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER || process.env.GMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  // 1. Gmail Preset
  if ((process.env.SMTP_SERVICE === 'gmail' || process.env.GMAIL_USER) && (pass || process.env.GMAIL_APP_PASSWORD)) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: user,
        pass: pass,
      },
    });
    isConfigured = true;
    console.log('[EmailService] Configured via Gmail Service for:', user);
    return transporter;
  }

  // 2. Resend API Key preset
  if (process.env.RESEND_API_KEY) {
    transporter = nodemailer.createTransport({
      host: 'smtp.resend.com',
      port: 465,
      secure: true,
      auth: {
        user: 'resend',
        pass: process.env.RESEND_API_KEY,
      },
    });
    isConfigured = true;
    console.log('[EmailService] Configured via Resend SMTP');
    return transporter;
  }

  // 3. Custom SMTP Configuration
  if (host && user && pass) {
    transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      tls: {
        rejectUnauthorized: process.env.NODE_ENV === 'production',
      },
    });
    isConfigured = true;
    console.log(`[EmailService] Configured custom SMTP (${host}:${port})`);
    return transporter;
  }

  // 4. Development / Simulation Mode (Does not throw, logs details)
  console.log('[EmailService] Running in Development / Simulation Mode (no live SMTP credentials provided)');
  isConfigured = false;
  return null;
}

/**
 * Verify transporter connectivity
 */
export async function verifyEmailConnection() {
  const t = getEmailTransporter();
  if (!t) {
    return {
      connected: false,
      mode: 'simulation',
      message: 'SMTP credentials not configured. Emails will be logged to server console.',
    };
  }

  try {
    await t.verify();
    return {
      connected: true,
      mode: 'live',
      message: 'SMTP connection successfully verified with server.',
    };
  } catch (err) {
    console.warn('[EmailService] SMTP verification failed:', err.message);
    return {
      connected: false,
      mode: 'error',
      message: `SMTP connection failed: ${err.message}`,
    };
  }
}

/**
 * Core sendEmail function
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
  from = DEFAULT_FROM,
  replyTo,
}) {
  if (!to) {
    throw new Error('Recipient "to" email address is required');
  }

  const t = getEmailTransporter();

  // If live transporter is ready
  if (t && isConfigured) {
    try {
      const info = await t.sendMail({
        from,
        to,
        replyTo: replyTo || from,
        subject,
        text: text || html?.replace(/<[^>]*>?/gm, '') || '',
        html,
      });

      console.log(`[EmailService] Sent email to ${to} (Message ID: ${info.messageId})`);
      return { success: true, messageId: info.messageId, mode: 'live' };
    } catch (error) {
      console.error(`[EmailService] Failed to send email to ${to}:`, error.message);
      // In development or demo, fallback to logging
      if (process.env.NODE_ENV !== 'production') {
        return { success: true, error: error.message, mode: 'fallback-logged' };
      }
      throw error;
    }
  }

  // Simulation / Development Fallback
  console.log('----------------------------------------------------');
  console.log('[EmailService: SIMULATION LOG]');
  console.log(`To: ${to}`);
  console.log(`From: ${from}`);
  console.log(`Subject: ${subject}`);
  console.log(`Preview: ${(text || html?.replace(/<[^>]*>?/gm, '') || '').slice(0, 160)}...`);
  console.log('----------------------------------------------------');

  return {
    success: true,
    mode: 'simulation',
    message: 'Email logged to server console (configure SMTP in .env for live dispatch)',
  };
}

/* ==============================================================================
 * BRANDED HTML EMAIL TEMPLATES (ONEVOO - INDIA 2026 CREATOR ECOSYSTEM)
 * ============================================================================== */

function wrapEmailLayout({ title, content, ctaText, ctaUrl }) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #0b0d13;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e2e8f0;
      -webkit-font-smoothing: antialiased;
    }
    .email-container {
      max-width: 600px;
      margin: 40px auto;
      background-color: #12151e;
      border: 1px solid #1e2433;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
    }
    .header {
      padding: 36px 32px 24px;
      text-align: center;
      border-bottom: 1px solid #1a202c;
      background: linear-gradient(180deg, #161a26 0%, #12151e 100%);
    }
    .logo-badge {
      display: inline-block;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #ffffff;
      text-decoration: none;
    }
    .logo-accent {
      color: #a7f36b;
    }
    .subtitle {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #64748b;
      margin-top: 6px;
    }
    .content {
      padding: 36px 32px;
      line-height: 1.6;
      font-size: 15px;
      color: #cbd5e1;
    }
    .highlight-box {
      background-color: #181d29;
      border-left: 3px solid #a7f36b;
      padding: 16px 20px;
      border-radius: 0 10px 10px 0;
      margin: 24px 0;
      font-size: 14px;
    }
    .btn-primary {
      display: inline-block;
      background-color: #a7f36b;
      color: #090b0e;
      font-weight: 700;
      font-size: 14px;
      text-decoration: none;
      padding: 14px 28px;
      border-radius: 999px;
      margin: 24px 0 12px;
      text-align: center;
    }
    .footer {
      padding: 24px 32px 32px;
      background-color: #0e1017;
      border-top: 1px solid #1a202c;
      text-align: center;
      font-size: 12px;
      color: #64748b;
    }
    .footer a {
      color: #94a3b8;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="header">
      <div class="logo-badge">ONE<span class="logo-accent">VOO</span></div>
      <div class="subtitle">Your People. Your Passions. Your Pace.</div>
    </div>
    <div class="content">
      ${content}
      ${ctaText && ctaUrl ? `
        <div style="text-align: center;">
          <a href="${ctaUrl}" class="btn-primary" target="_blank">${ctaText}</a>
        </div>
      ` : ''}
    </div>
    <div class="footer">
      <p style="margin: 0 0 8px;">Onevoo — The Human-Centered Creator Ecosystem · India 2026</p>
      <p style="margin: 0;">You received this email because of your activity on <a href="https://onevoo.in">onevoo.in</a>.</p>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * 1. Send Welcome Email
 */
export async function sendWelcomeEmail({ to, name }) {
  const cleanName = name || 'Creator';
  const subject = 'Welcome to Onevoo — Your Space to Belong & Grow';
  const html = wrapEmailLayout({
    title: subject,
    content: `
      <h2 style="color: #ffffff; margin-top: 0; font-size: 22px; font-weight: 700;">Welcome, ${cleanName}! 👋</h2>
      <p>We are thrilled to welcome you to <strong>Onevoo</strong>, India's human-centered creator ecosystem designed for short-form video discovery, genuine expression, and meaningful brand collaborations.</p>
      
      <div class="highlight-box">
        <strong style="color: #a7f36b; display: block; margin-bottom: 4px;">What you can do right now:</strong>
        • Discover original short-form videos across tech, art, travel & lifestyle.<br>
        • Create and curate your personal reels and video collections.<br>
        • Collaborate directly with verified Indian and global brands without middlemen.
      </div>

      <p>Take things at your own pace — your creativity deserves space to flourish.</p>
    `,
    ctaText: 'Explore Onevoo Now →',
    ctaUrl: process.env.FRONTEND_URL || 'https://onevoo.in/discover',
  });

  return sendEmail({ to, subject, html });
}

/**
 * 2. Send 6-Digit Email Verification / OTP Code
 */
export async function sendVerificationCodeEmail({ to, name, code, expiryMinutes = 15 }) {
  const cleanName = name || 'User';
  const subject = `Your Onevoo Verification Code is ${code}`;
  const html = wrapEmailLayout({
    title: subject,
    content: `
      <h2 style="color: #ffffff; margin-top: 0; font-size: 20px;">Verify Your Email Address</h2>
      <p>Hi ${cleanName},</p>
      <p>Please use the following 6-digit verification code to complete your request on Onevoo:</p>
      
      <div style="text-align: center; margin: 32px 0;">
        <span style="display: inline-block; font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #a7f36b; background: #181d29; border: 1px dashed #2f384a; padding: 14px 28px; border-radius: 12px; font-family: monospace;">
          ${code}
        </span>
      </div>

      <p style="font-size: 13px; color: #94a3b8; text-align: center;">
        This code is valid for <strong>${expiryMinutes} minutes</strong>. If you did not request this verification, you can safely ignore this email.
      </p>
    `,
  });

  return sendEmail({ to, subject, html });
}

/**
 * 3. Send Contact / Brand Inquiry Notification
 */
export async function sendContactInquiryNotification({ name, email, inquiryType, message }) {
  // A. Notify Admin / Team
  const adminSubject = `[Onevoo Inquiry] New ${inquiryType || 'General'} message from ${name}`;
  const adminHtml = wrapEmailLayout({
    title: adminSubject,
    content: `
      <h2 style="color: #ffffff; margin-top: 0; font-size: 20px;">New Website Inquiry Received</h2>
      <div class="highlight-box">
        <strong>Sender Name:</strong> ${name}<br>
        <strong>Email:</strong> <a href="mailto:${email}" style="color: #a7f36b;">${email}</a><br>
        <strong>Category:</strong> ${inquiryType || 'General'}
      </div>
      <p><strong>Message Content:</strong></p>
      <div style="background: #0d1017; border: 1px solid #1e2433; border-radius: 8px; padding: 16px; color: #cbd5e1; font-style: italic; white-space: pre-wrap;">
        "${message}"
      </div>
    `,
    ctaText: 'Reply to Sender',
    ctaUrl: `mailto:${email}?subject=Re: Onevoo Inquiry (${inquiryType || 'General'})`,
  });

  // B. Auto-reply to user acknowledging receipt
  const userSubject = 'We received your message — Onevoo Team';
  const userHtml = wrapEmailLayout({
    title: userSubject,
    content: `
      <h2 style="color: #ffffff; margin-top: 0; font-size: 20px;">Thank you for reaching out, ${name}!</h2>
      <p>We have successfully received your inquiry regarding <strong>${inquiryType || 'collaboration'}</strong>.</p>
      <p>Our team reviews every message carefully and will get back to you within 24–48 hours.</p>
      <div class="highlight-box">
        <strong>A copy of your message:</strong><br>
        <span style="font-style: italic; color: #94a3b8;">"${message.slice(0, 200)}${message.length > 200 ? '...' : ''}"</span>
      </div>
    `,
    ctaText: 'Visit Onevoo',
    ctaUrl: 'https://onevoo.in',
  });

  // Send admin notification
  const adminResult = await sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    replyTo: email,
    subject: adminSubject,
    html: adminHtml,
  });

  // Send user acknowledgment
  const userResult = await sendEmail({
    to: email,
    subject: userSubject,
    html: userHtml,
  });

  return { adminResult, userResult };
}

/**
 * 4. Send Booking & Brand Deal Confirmation
 */
export async function sendBookingConfirmationEmail({
  to,
  clientName,
  creatorName,
  date,
  serviceType = 'Brand Shoot & Reel Collaboration',
  referenceId,
}) {
  const subject = `Booking Confirmed: ${serviceType} with ${creatorName}`;
  const html = wrapEmailLayout({
    title: subject,
    content: `
      <h2 style="color: #ffffff; margin-top: 0; font-size: 20px;">Your Booking is Confirmed! 🎬</h2>
      <p>Hi ${clientName},</p>
      <p>Your session with <strong>${creatorName}</strong> has been secured.</p>
      
      <div class="highlight-box">
        <strong>Reference ID:</strong> ${referenceId || 'ONV-' + Math.floor(100000 + Math.random() * 900000)}<br>
        <strong>Service:</strong> ${serviceType}<br>
        <strong>Scheduled Date:</strong> ${date || 'To be scheduled with creator'}<br>
        <strong>Status:</strong> <span style="color: #a7f36b; font-weight: bold;">Confirmed</span>
      </div>

      <p>Our creator operations team will sync with you on shoot specifications, deliverables, and calendar coordination.</p>
    `,
    ctaText: 'View Booking Details',
    ctaUrl: 'https://onevoo.in/booking-confirmation',
  });

  return sendEmail({ to, subject, html });
}

/**
 * 5. Send Owner Reel Submission Documentation Email (Approval Request)
 */
export async function sendOwnerReelSubmissionNotification({
  submissionId,
  creatorName,
  creatorHandle,
  creatorEmail,
  userId,
  city,
  title,
  brandName,
  caption,
  payoutDisplay,
  fileSizeMb,
  cloudinaryPublicId,
  profileFolder,
  usedQuota,
  maxQuota,
}) {
  const subject = `[Onevoo Reel Review] ${creatorName} (@${creatorHandle}) submitted "${title}"`;
  const html = wrapEmailLayout({
    title: subject,
    content: `
      <h2 style="color: #ffffff; margin-top: 0; font-size: 20px;">New Creator Story / Reel Pending Owner Approval 🎬</h2>
      <p>A verified creator has uploaded a new 9:16 reel/story to their secured Cloudinary profile vault and is awaiting your approval before it appears on the public Creator Showcase.</p>

      <div class="highlight-box">
        <strong>Submission Documentation</strong><br>
        <strong>Submission ID:</strong> ${submissionId}<br>
        <strong>Title:</strong> ${title}<br>
        <strong>Brand / Campaign:</strong> ${brandName}<br>
        <strong>Scope / Payout:</strong> ${payoutDisplay}<br>
        <strong>Caption:</strong> ${caption || '—'}<br>
        <strong>Submitted At:</strong> ${new Date().toISOString()}
      </div>

      <div class="highlight-box">
        <strong>Creator Identity &amp; Quota</strong><br>
        <strong>Creator:</strong> ${creatorName} (@${creatorHandle})<br>
        <strong>Email:</strong> ${creatorEmail}<br>
        <strong>User ID:</strong> ${userId || 'N/A'}<br>
        <strong>City:</strong> ${city}<br>
        <strong>Reel Quota Usage:</strong> ${usedQuota} / ${maxQuota} reels used
      </div>

      <div class="highlight-box">
        <strong>Cloudinary Storage Identification</strong><br>
        <strong>Storage Folder:</strong> ${profileFolder || 'onevoo/profiles/secured'}<br>
        <strong>Cloudinary Public ID:</strong> ${cloudinaryPublicId || 'N/A'}<br>
        <strong>Video File Size:</strong> ${fileSizeMb ? `${fileSizeMb} MB` : 'N/A'}<br>
        <strong>Delivery Mode:</strong> Authenticated (Signed URLs Only)
      </div>

      <p>Review the reel and approve or reject it from your Admin Reel Moderation Desk. Approved reels appear automatically on the public Creator Showcase.</p>
    `,
    ctaText: 'Review & Approve in Admin Desk',
    ctaUrl: 'https://www.onevoo.in/admin/reels',
  });

  return sendEmail({
    to: ADMIN_NOTIFICATION_EMAIL,
    replyTo: creatorEmail,
    subject,
    html,
  });
}
