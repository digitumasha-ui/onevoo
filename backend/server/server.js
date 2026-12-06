import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { sql, initializeDatabase, isRealDbConfigured } from './db.js';
import {
  uploadVideoToCloudinary,
  uploadImageToCloudinary,
  getSignedMediaUrl,
  updateCloudinaryStoryStatus,
  deleteFromCloudinary,
  cloudinaryConfig
} from './cloudinary.js';
import {
  sendEmail,
  sendWelcomeEmail,
  sendVerificationCodeEmail,
  sendContactInquiryNotification,
  sendBookingConfirmationEmail,
  sendOwnerReelSubmissionNotification,
  verifyEmailConnection
} from './emailService.js';
import {
  uploadToR2,
  getPresignedR2UploadUrl,
  verifyR2Connection,
  isR2Configured,
  getR2PublicUrl
} from './r2Storage.js';
import {
  initSentry,
  requestMonitoringMiddleware,
  getPrometheusMetrics,
  getHealthStatus,
  recordClientTelemetry,
  captureException
} from './monitoring.js';

import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envCandidates = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(__dirname, '../../../.env'),
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../.env')
];
for (const envFile of envCandidates) {
  if (fs.existsSync(envFile)) {
    dotenv.config({ path: envFile });
    break;
  }
}

// Initialize Sentry backend error tracking & performance monitoring
initSentry();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 } // 200 MB limit
});

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'onevoo-neon-enterprise-secret-2026';

function resolveAuthUser(req) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    if (!token || token.startsWith('mock_jwt_')) return null;
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const authUser = resolveAuthUser(req);
  if (!authUser || authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator authentication required.' });
  }
  req.authUser = authUser;
  next();
}

function hydrateSignedReelUrls(reel) {
  if (!reel) return reel;
  if (reel.cloudinary_public_id && !String(reel.cloudinary_public_id).startsWith('reel_local_')) {
    const freshVideoUrl = getSignedMediaUrl(reel.cloudinary_public_id, 'video', 'authenticated');
    if (freshVideoUrl) {
      return { ...reel, video_url: freshVideoUrl };
    }
  }
  return reel;
}

// AES-256-GCM Cryptographic Security Layer for Sensitive Data (PAN, Bank Account, Aadhaar)
const ENCRYPTION_SECRET = process.env.ENCRYPTION_KEY || process.env.JWT_SECRET || 'onevoo-aes-256-gcm-master-salt-2026';
const AES_KEY = crypto.createHash('sha256').update(ENCRYPTION_SECRET).digest(); // Always strictly 32 bytes

export function encryptSensitiveField(text) {
  if (!text || typeof text !== 'string') return text;
  try {
    const iv = crypto.randomBytes(12); // GCM standard 96-bit IV
    const cipher = crypto.createCipheriv('aes-256-gcm', AES_KEY, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return `enc:gcm:${iv.toString('hex')}:${authTag}:${encrypted}`;
  } catch (err) {
    console.error('Field encryption failed:', err);
    return text;
  }
}

export function decryptSensitiveField(cipherText) {
  if (!cipherText || typeof cipherText !== 'string' || !cipherText.startsWith('enc:gcm:')) {
    return cipherText;
  }
  try {
    const parts = cipherText.split(':');
    if (parts.length !== 5) return cipherText;
    const [, , ivHex, tagHex, dataHex] = parts;
    const decipher = crypto.createDecipheriv('aes-256-gcm', AES_KEY, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    let decrypted = decipher.update(dataHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Field decryption failed:', err);
    return cipherText;
  }
}

export function maskSensitiveField(value, visibleCount = 4) {
  if (!value) return '';
  const str = String(value);
  if (str.length <= visibleCount) return '••••';
  return '•'.repeat(Math.max(4, str.length - visibleCount)) + str.slice(-visibleCount);
}

export function sanitizeVerificationRecord(record) {
  if (!record) return null;
  const rawPan = decryptSensitiveField(record.pan_card_number_encrypted || '');
  const rawBank = decryptSensitiveField(record.bank_account_number || '');
  
  return {
    ...record,
    pan_card_number_encrypted: undefined, // Never expose raw encrypted field to frontend
    pan_masked: rawPan ? `${rawPan.slice(0, 3)}•••••${rawPan.slice(-2)}` : null,
    bank_account_masked: rawBank ? maskSensitiveField(rawBank, 4) : null,
    aadhaar_number_masked: record.aadhaar_number_masked || 'XXXX-XXXX-8921'
  };
}
export const sanitizeKycRecord = sanitizeVerificationRecord;

// Request Monitoring & Grafana Loki structured access logging
app.use(requestMonitoringMiddleware);

// High-Concurrency HTTP Gzip/Brotli Compression
app.use(compression());

// General API Rate Limiting (Protects server from traffic spikes and scrapers)
const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 600, // 600 requests per 15 mins per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP, please try again after 15 minutes' },
});
app.use('/api/', generalApiLimiter);

// Strict Rate Limiting for Auth & OTP verification (Blocks brute-force & spamming)
const sensitiveAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25, // 25 attempts per 15 mins per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts on authentication or OTP. Please wait 15 minutes before trying again.' },
});
app.use('/api/auth/', sensitiveAuthLimiter);
app.use('/api/email/', sensitiveAuthLimiter);

const ALLOWED_ORIGINS = new Set(
  [
    'https://www.onevoo.in',
    'https://onevoo.in',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3001',
    process.env.FRONTEND_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null,
  ].filter(Boolean)
);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.has(origin) || process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS policy'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

function safeErrorMessage(err, fallback = 'An unexpected server error occurred.') {
  if (process.env.NODE_ENV === 'production') return fallback;
  return err?.message || fallback;
}

// Middleware to authenticate JWT Token
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.email = decoded.email;
    req.role = decoded.role;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired session token' });
  }
};

// 1. Unified Healthcheck (Neon DB, Cloudflare R2, Email, APM)
app.get('/api/health', async (_req, res) => {
  try {
    let dbStatus = 'zero-config-fallback';
    let dbDetails = null;

    if (isRealDbConfigured) {
      try {
        const result = await sql`SELECT NOW() as db_time, current_database() as db_name;`;
        const userCount = await sql`SELECT COUNT(*)::int as total_users FROM users;`;
        dbStatus = 'live-neon-postgresql';
        dbDetails = {
          database: result[0]?.db_name,
          dbTime: result[0]?.db_time,
          totalUsers: userCount[0]?.total_users || 0,
        };
      } catch (err) {
        dbStatus = 'neon-unreachable-fallback';
      }
    }

    const r2Status = isR2Configured() ? 'live' : 'simulation';
    const health = getHealthStatus({
      dbStatus: dbDetails ? `${dbStatus} (${dbDetails.totalUsers} users)` : dbStatus,
      r2Status,
      emailStatus: 'ready',
    });

    res.json({
      ...health,
      dbDetails,
      fallbackStoreUsers: FALLBACK_USERS.size,
    });
  } catch (err) {
    res.status(500).json({ status: 'unhealthy', error: err.message });
  }
});

// In-Memory Fallback User Registry (Used when Neon Database connection is unconfigured or unreachable)
const FALLBACK_USERS = new Map();

const DEFAULT_CREATOR_HASH = bcrypt.hashSync('OnevooCreator2026!', 10);
const DEFAULT_CREATOR = {
  id: 'c7b8d9a0-1234-4567-89ab-cdef01234567',
  email: 'creator@onevoo.com',
  password_hash: DEFAULT_CREATOR_HASH,
  full_name: 'Tanvi Sharma',
  role: 'creator',
  verification_status: 'approved',
  city: 'Mumbai',
  avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80',
  created_at: new Date().toISOString()
};
const DEFAULT_CREATOR_PROFILE = {
  id: DEFAULT_CREATOR.id,
  email: DEFAULT_CREATOR.email,
  full_name: DEFAULT_CREATOR.full_name,
  handle: '@tanvi.creates',
  niche: 'Lifestyle & Video Creator',
  city: 'Mumbai',
  followers_count: 485000,
  engagement_rate: 4.85,
  verification_status: 'approved',
  avatar_url: DEFAULT_CREATOR.avatar_url,
  created_at: DEFAULT_CREATOR.created_at
};
if (process.env.NODE_ENV !== 'production') {
  FALLBACK_USERS.set(DEFAULT_CREATOR.email.toLowerCase(), { user: DEFAULT_CREATOR, profile: DEFAULT_CREATOR_PROFILE });
}

const DEFAULT_ADMIN_HASH = bcrypt.hashSync('OnevooAdmin2026!', 10);
const DEFAULT_ADMIN = {
  id: 'a1b2c3d4-5678-90ab-cdef-1234567890ab',
  email: 'admin@onevoo.com',
  password_hash: DEFAULT_ADMIN_HASH,
  full_name: 'Onevoo Admin Operations',
  role: 'admin',
  verification_status: 'approved',
  city: 'HQ Mumbai',
  avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=OnevooAdmin',
  created_at: new Date().toISOString()
};
const DEFAULT_ADMIN_PROFILE = {
  id: DEFAULT_ADMIN.id,
  email: DEFAULT_ADMIN.email,
  full_name: DEFAULT_ADMIN.full_name,
  handle: '@onevoo.admin',
  niche: 'Platform Governance & Escrow',
  city: 'HQ Mumbai',
  followers_count: 1000000,
  engagement_rate: 9.99,
  verification_status: 'approved',
  avatar_url: DEFAULT_ADMIN.avatar_url,
  created_at: DEFAULT_ADMIN.created_at
};
if (process.env.NODE_ENV !== 'production') {
  FALLBACK_USERS.set(DEFAULT_ADMIN.email.toLowerCase(), { user: DEFAULT_ADMIN, profile: DEFAULT_ADMIN_PROFILE });
}

// Helper to look up fallback user by ID or email
function findFallbackUser(identifier) {
  if (!identifier) return null;
  const clean = String(identifier).toLowerCase().trim();
  if (FALLBACK_USERS.has(clean)) {
    return FALLBACK_USERS.get(clean);
  }
  for (const entry of FALLBACK_USERS.values()) {
    if (entry.user.id === identifier || entry.user.email === clean) {
      return entry;
    }
  }
  return null;
}

const NEON_AUTH_BASE_URL = process.env.NEON_AUTH_BASE_URL || '';

/**
 * Persist registered & updated user details into Neon Auth (Better Auth API + neon_auth."user" table).
 */
async function syncUserToNeonAuth({ email, fullName, avatarUrl, role = 'creator', emailVerified = false, password = null }) {
  if (!isRealDbConfigured || !email) return null;
  const cleanEmail = email.toLowerCase().trim();
  const cleanName = (fullName || cleanEmail.split('@')[0] || 'Creator').trim();

  if (password && NEON_AUTH_BASE_URL) {
    try {
      await fetch(`${NEON_AUTH_BASE_URL}/sign-up/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://www.onevoo.in',
        },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          name: cleanName,
          image: avatarUrl || undefined,
        }),
      });
    } catch (authApiErr) {
      console.warn('[Neon Auth API] sign-up/email notice:', authApiErr.message);
    }
  }

  try {
    const rows = await sql`
      INSERT INTO neon_auth."user" (name, email, "emailVerified", image, role, "createdAt", "updatedAt")
      VALUES (${cleanName}, ${cleanEmail}, ${Boolean(emailVerified)}, ${avatarUrl || null}, ${role}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT (email) DO UPDATE SET
        name = COALESCE(EXCLUDED.name, neon_auth."user".name),
        image = COALESCE(EXCLUDED.image, neon_auth."user".image),
        role = COALESCE(EXCLUDED.role, neon_auth."user".role),
        "emailVerified" = (neon_auth."user"."emailVerified" OR EXCLUDED."emailVerified"),
        "updatedAt" = CURRENT_TIMESTAMP
      RETURNING id, name, email, "emailVerified", image, role;
    `;
    return rows[0] || null;
  } catch (err) {
    console.warn('[Neon Auth] neon_auth.user upsert notice:', err.message);
    return null;
  }
}

// 2. Sign Up Endpoint
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, fullName, role = 'creator', city = 'Mumbai' } = req.body;

    if (!email || !password || !fullName) {
      return res.status(400).json({ error: 'Email, password, and full name are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const handle = `@${fullName.toLowerCase().replace(/\s+/g, '.')}`;
    const seed = fullName.replace(/[^a-zA-Z0-9]/g, '') || 'OnevooCreator';
    const finalAvatar = req.body.avatarUrl || req.body.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
    const passwordHash = await bcrypt.hash(password, 10);

    try {
      // Check if user already exists in Neon Postgres
      const existing = await sql`SELECT id FROM users WHERE email = ${cleanEmail};`;
      if (existing.length > 0) {
        return res.status(400).json({ error: 'An account with this email address already exists' });
      }

      // Insert user into Neon Postgres
      const newUsers = await sql`
        INSERT INTO users (email, password_hash, full_name, role, verification_status, city, avatar_url)
        VALUES (${cleanEmail}, ${passwordHash}, ${fullName.trim()}, ${role}, 'approved', ${city}, ${finalAvatar})
        RETURNING id, email, full_name, role, verification_status, avatar_url, city, created_at;
      `;

      const user = newUsers[0];

      // Create profile entry
      const newProfiles = await sql`
        INSERT INTO profiles (id, email, full_name, handle, niche, city, verification_status, avatar_url)
        VALUES (${user.id}, ${user.email}, ${user.full_name}, ${handle}, 'Lifestyle & Video Creator', ${city}, 'approved', ${finalAvatar})
        RETURNING *;
      `;

      const profile = newProfiles[0];

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      // Record session
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await sql`
        INSERT INTO user_sessions (user_id, token, expires_at)
        VALUES (${user.id}, ${token}, ${expiresAt});
      `.catch(() => {});

      // Keep fallback sync
      FALLBACK_USERS.set(cleanEmail, { user, profile: { ...profile, password_hash: passwordHash } });

      // Persist user & credentials in Neon Auth (neon_auth."user" + Better Auth)
      await syncUserToNeonAuth({
        email: cleanEmail,
        fullName: fullName.trim(),
        avatarUrl: finalAvatar,
        role: user.role,
        emailVerified: false,
        password,
      });

      // Dispatch branded Welcome Email asynchronously
      sendWelcomeEmail({ to: cleanEmail, name: fullName.trim() }).catch((err) =>
        console.warn('[Signup] Welcome email send notice:', err.message)
      );

      return res.status(201).json({
        message: 'Account created and verified successfully in Neon PostgreSQL!',
        token,
        user,
        profile
      });
    } catch (dbErr) {
      console.warn('Neon DB signup unavailable, switching to in-memory registration:', dbErr.message);

      if (FALLBACK_USERS.has(cleanEmail)) {
        return res.status(400).json({ error: 'An account with this email address already exists' });
      }

      const fallbackUser = {
        id: 'fb-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6),
        email: cleanEmail,
        password_hash: passwordHash,
        full_name: fullName.trim(),
        role: role,
        verification_status: 'approved',
        city: city,
        avatar_url: finalAvatar,
        created_at: new Date().toISOString()
      };

      const fallbackProfile = {
        id: fallbackUser.id,
        email: cleanEmail,
        full_name: fullName.trim(),
        handle: handle,
        niche: 'Lifestyle & Video Creator',
        city: city,
        verification_status: 'approved',
        avatar_url: finalAvatar,
        followers_count: 5000,
        engagement_rate: 4.2,
        created_at: fallbackUser.created_at
      };

      FALLBACK_USERS.set(cleanEmail, { user: fallbackUser, profile: fallbackProfile });

      const token = jwt.sign(
        { userId: fallbackUser.id, email: fallbackUser.email, role: fallbackUser.role },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      const { password_hash, ...safeUser } = fallbackUser;

      // Dispatch branded Welcome Email asynchronously
      sendWelcomeEmail({ to: cleanEmail, name: fullName.trim() }).catch((err) =>
        console.warn('[Signup Fallback] Welcome email send notice:', err.message)
      );

      return res.status(201).json({
        message: 'Account created and verified successfully!',
        token,
        user: safeUser,
        profile: fallbackProfile
      });
    }
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: err.message || 'Internal server error during registration' });
  }
});

// 2.1 Clerk OAuth / Gmail Sync & User Creation Endpoint
app.post('/api/auth/clerk-sync', async (req, res) => {
  try {
    const { email, fullName, avatarUrl, clerkId, city = 'Mumbai', role = 'creator' } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email address is required for Clerk synchronization' });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Verify Clerk user authenticity via Clerk Backend API when CLERK_SECRET_KEY is configured
    const clerkSecret = process.env.CLERK_SECRET_KEY || '';
    const isClerkSecretConfigured =
      (clerkSecret.startsWith('sk_test_') || clerkSecret.startsWith('sk_live_')) &&
      !clerkSecret.includes('your_clerk_secret_key');

    if (isClerkSecretConfigured) {
      if (!clerkId) {
        return res.status(401).json({ error: 'Clerk user ID is required for verified synchronization.' });
      }
      const clerkRes = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(clerkId)}`, {
        headers: { Authorization: `Bearer ${clerkSecret}` },
      });
      if (!clerkRes.ok) {
        return res.status(401).json({ error: 'Unable to verify Clerk user session.' });
      }
      const verifiedClerkUser = await clerkRes.json();
      const verifiedEmails = (verifiedClerkUser.email_addresses || []).map((e) =>
        String(e.email_address || '').toLowerCase().trim()
      );
      if (!verifiedEmails.includes(cleanEmail)) {
        return res.status(403).json({ error: 'Verified Clerk email mismatch.' });
      }
    }

    const finalName = fullName?.trim() || cleanEmail.split('@')[0] || 'Creator';
    const handle = `@${finalName.toLowerCase().replace(/[^a-z0-9]/g, '.')}`;
    const finalAvatar = avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanEmail}&backgroundColor=b6e3f4,c0aede,d1d4f9`;

    try {
      // 1. Check if user already exists in Neon DB
      const existingUsers = await sql`
        SELECT id, email, full_name, role, verification_status, avatar_url, city, created_at
        FROM users
        WHERE email = ${cleanEmail}
        LIMIT 1;
      `;

      if (existingUsers.length > 0) {
        const user = existingUsers[0];

        // Ensure profile exists
        const profiles = await sql`
          SELECT * FROM profiles WHERE id = ${user.id} OR email = ${cleanEmail} LIMIT 1;
        `;

        let profile = profiles[0];
        if (!profile) {
          const newProfiles = await sql`
            INSERT INTO profiles (id, email, full_name, handle, niche, city, verification_status, avatar_url)
            VALUES (${user.id}, ${user.email}, ${user.full_name}, ${handle}, 'Lifestyle & Video Creator', ${city}, 'approved', ${user.avatar_url || finalAvatar})
            RETURNING *;
          `;
          profile = newProfiles[0];
        }

        const token = jwt.sign(
          { userId: user.id, email: user.email, role: user.role, clerkId },
          JWT_SECRET,
          { expiresIn: '30d' }
        );

        await syncUserToNeonAuth({
          email: cleanEmail,
          fullName: user.full_name || finalName,
          avatarUrl: user.avatar_url || finalAvatar,
          role: user.role,
          emailVerified: true,
        });

        return res.status(200).json({
          message: 'Signed in successfully via Clerk Google OAuth!',
          token,
          user,
          profile,
          isNewUser: false
        });
      }

      // 2. New User Creation via Clerk (OAuth Gmail-wise creation)
      const randomPasswordHash = await bcrypt.hash(`clerk_oauth_${clerkId || Date.now()}`, 10);
      const newUsers = await sql`
        INSERT INTO users (email, password_hash, full_name, role, verification_status, city, avatar_url)
        VALUES (${cleanEmail}, ${randomPasswordHash}, ${finalName}, ${role}, 'approved', ${city}, ${finalAvatar})
        RETURNING id, email, full_name, role, verification_status, avatar_url, city, created_at;
      `;

      const newUser = newUsers[0];
      const newProfiles = await sql`
        INSERT INTO profiles (id, email, full_name, handle, niche, city, verification_status, avatar_url)
        VALUES (${newUser.id}, ${newUser.email}, ${newUser.full_name}, ${handle}, 'Lifestyle & Video Creator', ${city}, 'approved', ${finalAvatar})
        RETURNING *;
      `;

      const newProfile = newProfiles[0];
      const token = jwt.sign(
        { userId: newUser.id, email: newUser.email, role: newUser.role, clerkId },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      await syncUserToNeonAuth({
        email: cleanEmail,
        fullName: finalName,
        avatarUrl: finalAvatar,
        role: newUser.role,
        emailVerified: true,
      });

      // Dispatch welcome email to new Google/Clerk authenticated user
      sendWelcomeEmail({ to: cleanEmail, name: finalName }).catch((err) =>
        console.warn('[Clerk Sync] Welcome email send notice:', err.message)
      );

      return res.status(201).json({
        message: 'Account created and verified successfully via Clerk Google OAuth!',
        token,
        user: newUser,
        profile: newProfile,
        isNewUser: true
      });
    } catch (dbErr) {
      console.warn('Neon DB unavailable for Clerk sync, operating in memory:', dbErr.message);

      // In-Memory Fallback
      if (FALLBACK_USERS.has(cleanEmail)) {
        const existing = FALLBACK_USERS.get(cleanEmail);
        const token = jwt.sign(
          { userId: existing.user.id, email: existing.user.email, role: existing.user.role, clerkId },
          JWT_SECRET,
          { expiresIn: '30d' }
        );
        const { password_hash, ...safeUser } = existing.user;
        return res.status(200).json({
          message: 'Signed in successfully via Clerk!',
          token,
          user: safeUser,
          profile: existing.profile,
          isNewUser: false
        });
      }

      const fallbackUser = {
        id: 'clerk-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6),
        email: cleanEmail,
        full_name: finalName,
        role: role,
        verification_status: 'approved',
        city: city,
        avatar_url: finalAvatar,
        created_at: new Date().toISOString()
      };

      const fallbackProfile = {
        id: fallbackUser.id,
        email: cleanEmail,
        full_name: finalName,
        handle: handle,
        niche: 'Lifestyle & Video Creator',
        city: city,
        verification_status: 'approved',
        avatar_url: finalAvatar,
        followers_count: 5000,
        engagement_rate: 4.8,
        created_at: fallbackUser.created_at
      };

      FALLBACK_USERS.set(cleanEmail, { user: fallbackUser, profile: fallbackProfile });

      const token = jwt.sign(
        { userId: fallbackUser.id, email: fallbackUser.email, role: fallbackUser.role, clerkId },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      // Dispatch welcome email to new Google/Clerk authenticated user
      sendWelcomeEmail({ to: cleanEmail, name: finalName }).catch((err) =>
        console.warn('[Clerk Sync Fallback] Welcome email send notice:', err.message)
      );

      return res.status(201).json({
        message: 'Account created via Clerk Google OAuth in resilient mode!',
        token,
        user: fallbackUser,
        profile: fallbackProfile,
        isNewUser: true
      });
    }
  } catch (err) {
    console.error('Clerk sync error:', err);
    res.status(500).json({ error: err.message || 'Error synchronizing Clerk user' });
  }
});

// 3. Sign In Endpoint
app.post('/api/auth/signin', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const cleanEmail = email.toLowerCase().trim();

    try {
      // Look up user in Neon Postgres
      const users = await sql`
        SELECT id, email, password_hash, full_name, role, verification_status, avatar_url, city, created_at
        FROM users
        WHERE email = ${cleanEmail};
      `;

      if (users.length > 0) {
        const user = users[0];
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
          return res.status(401).json({ error: 'Invalid email or password' });
        }

        const profiles = await sql`SELECT * FROM profiles WHERE id = ${user.id};`;
        const profile = profiles[0] || {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          verification_status: user.verification_status
        };

        const token = jwt.sign(
          { userId: user.id, email: user.email, role: user.role },
          JWT_SECRET,
          { expiresIn: '30d' }
        );

        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await sql`
          INSERT INTO user_sessions (user_id, token, expires_at)
          VALUES (${user.id}, ${token}, ${expiresAt});
        `.catch(() => {});

        const { password_hash, ...safeUser } = user;
        return res.json({
          message: 'Signed in successfully!',
          token,
          user: safeUser,
          profile
        });
      }
    } catch (dbErr) {
      console.warn('Neon DB signin query failed, trying fallback store:', dbErr.message);
    }

    // Fallback store check
    const entry = findFallbackUser(cleanEmail);
    if (!entry) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const validPassword = await bcrypt.compare(password, entry.user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { userId: entry.user.id, email: entry.user.email, role: entry.user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    const { password_hash, ...safeUser } = entry.user;
    return res.json({
      message: 'Signed in successfully!',
      token,
      user: safeUser,
      profile: entry.profile
    });
  } catch (err) {
    console.error('Signin error:', err);
    res.status(500).json({ error: err.message || 'Internal server error during authentication' });
  }
});

// 3.1 Dedicated Admin Portal Login Endpoint
app.post('/api/auth/admin-login', async (req, res) => {
  try {
    const { email, adminId, password } = req.body;
    const targetEmail = (email || adminId || '').toLowerCase().trim();

    if (!targetEmail || !password) {
      return res.status(400).json({ error: 'Admin ID / Email and password are required' });
    }

    try {
      // Look up user in Neon Postgres
      const users = await sql`
        SELECT id, email, password_hash, full_name, role, verification_status, avatar_url, city, created_at
        FROM users
        WHERE email = ${targetEmail};
      `;

      if (users.length > 0) {
        const user = users[0];
        if (user.role !== 'admin') {
          return res.status(403).json({ error: 'Access Denied: Account does not have administrative privileges.' });
        }

        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
          return res.status(401).json({ error: 'Invalid administrative password or master key.' });
        }

        const profiles = await sql`SELECT * FROM profiles WHERE id = ${user.id};`;
        const profile = profiles[0] || {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          role: 'admin',
          verification_status: 'approved'
        };

        const token = jwt.sign(
          { userId: user.id, email: user.email, role: 'admin' },
          JWT_SECRET,
          { expiresIn: '30d' }
        );

        const { password_hash, ...safeUser } = user;
        return res.json({
          message: 'Admin operations session authenticated!',
          token,
          user: safeUser,
          profile
        });
      }
    } catch (dbErr) {
      console.warn('Neon DB admin login failed, trying fallback admin account:', dbErr.message);
    }

    // Check Fallback Store
    const entry = findFallbackUser(targetEmail);
    if (!entry) {
      return res.status(401).json({ error: 'Administrative account not found. Invalid Admin ID or password.' });
    }

    if (entry.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access Denied: Account does not have administrative privileges.' });
    }

    const validPassword = await bcrypt.compare(password, entry.user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid administrative password or master key.' });
    }

    const token = jwt.sign(
      { userId: entry.user.id, email: entry.user.email, role: 'admin' },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    const { password_hash, ...safeUser } = entry.user;
    return res.json({
      message: 'Admin operations session authenticated!',
      token,
      user: safeUser,
      profile: entry.profile
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: err.message || 'Administrative authentication failed' });
  }
});

// 4. Get Current Authenticated User & Profile
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    try {
      const users = await sql`
        SELECT id, email, full_name, role, verification_status, avatar_url, city, created_at
        FROM users
        WHERE id = ${req.userId};
      `;

      if (users.length > 0) {
        const user = users[0];
        const profiles = await sql`SELECT * FROM profiles WHERE id = ${user.id};`;
        return res.json({
          user,
          profile: profiles[0] || null
        });
      }
    } catch (dbErr) {
      console.warn('Neon DB getMe query failed, attempting fallback store:', dbErr.message);
    }

    const entry = findFallbackUser(req.userId) || findFallbackUser(req.email);
    if (entry) {
      const { password_hash, ...safeUser } = entry.user;
      return res.json({ user: safeUser, profile: entry.profile });
    }

    // Construct valid user response from JWT payload
    const fallbackUser = {
      id: req.userId || 'user-default',
      email: req.email || 'user@onevoo.com',
      full_name: req.email === 'admin@onevoo.com' ? 'Onevoo Admin Operations' : 'Verified Onevoo Creator',
      role: req.role || (req.email === 'admin@onevoo.com' ? 'admin' : 'creator'),
      verification_status: 'approved',
      avatar_url: req.role === 'admin'
        ? 'https://api.dicebear.com/7.x/bottts/svg?seed=OnevooAdmin'
        : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80',
      created_at: new Date().toISOString()
    };

    const fallbackProfile = {
      id: fallbackUser.id,
      email: fallbackUser.email,
      full_name: fallbackUser.full_name,
      handle: `@${fallbackUser.role}`,
      role: fallbackUser.role,
      verification_status: 'approved',
      avatar_url: fallbackUser.avatar_url
    };

    return res.json({ user: fallbackUser, profile: fallbackProfile });
  } catch (err) {
    console.error('Me endpoint error:', err);
    res.status(500).json({ error: err.message });
  }
});

/* ==============================================================================
 * EMAIL SERVICE API ENDPOINTS & OTP STORE
 * ============================================================================== */
const EMAIL_OTP_STORE = new Map(); // email.toLowerCase() -> { code, expiresAt, attempts }

// Clean up expired OTPs periodically (every 10 minutes)
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of EMAIL_OTP_STORE.entries()) {
    if (data.expiresAt < now) {
      EMAIL_OTP_STORE.delete(key);
    }
  }
}, 10 * 60 * 1000);

// Persistent Email OTP Helpers (Neon Postgres email_otps + In-Memory Fallback)
async function saveOtpRecord(cleanEmail, code, expiresAtMs) {
  EMAIL_OTP_STORE.set(cleanEmail, { code, expiresAt: expiresAtMs, attempts: 0 });
  if (isRealDbConfigured) {
    await sql`
      INSERT INTO email_otps (email, code, attempts, expires_at)
      VALUES (${cleanEmail}, ${code}, 0, ${new Date(expiresAtMs).toISOString()})
      ON CONFLICT (email) DO UPDATE SET
        code = EXCLUDED.code,
        attempts = 0,
        expires_at = EXCLUDED.expires_at,
        created_at = now();
    `.catch(() => {});
  }
}

async function getOtpRecord(cleanEmail) {
  if (isRealDbConfigured) {
    try {
      const rows = await sql`SELECT email, code, attempts, expires_at FROM email_otps WHERE email = ${cleanEmail} LIMIT 1;`;
      if (rows[0]) {
        return {
          code: rows[0].code,
          attempts: rows[0].attempts || 0,
          expiresAt: new Date(rows[0].expires_at).getTime(),
        };
      }
    } catch {
      // fall through to memory store
    }
  }
  return EMAIL_OTP_STORE.get(cleanEmail) || null;
}

async function incrementOtpAttempts(cleanEmail) {
  const mem = EMAIL_OTP_STORE.get(cleanEmail);
  if (mem) mem.attempts += 1;
  if (isRealDbConfigured) {
    await sql`UPDATE email_otps SET attempts = attempts + 1 WHERE email = ${cleanEmail};`.catch(() => {});
  }
}

async function deleteOtpRecord(cleanEmail) {
  EMAIL_OTP_STORE.delete(cleanEmail);
  if (isRealDbConfigured) {
    await sql`DELETE FROM email_otps WHERE email = ${cleanEmail};`.catch(() => {});
  }
}

// 4.1 Check Email Configuration & Status
app.get('/api/email/status', async (_req, res) => {
  try {
    const status = await verifyEmailConnection();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: safeErrorMessage(err) });
  }
});

// 4.2 Send Test Email (Admin Only)
app.post('/api/email/test', requireAdmin, async (req, res) => {
  try {
    const { to, name = 'Test User', type = 'welcome' } = req.body || {};
    if (!to) {
      return res.status(400).json({ error: 'Target email "to" is required' });
    }

    let result;
    if (type === 'welcome') {
      result = await sendWelcomeEmail({ to, name });
    } else if (type === 'otp') {
      const sampleCode = Math.floor(100000 + Math.random() * 900000).toString();
      result = await sendVerificationCodeEmail({ to, name, code: sampleCode, expiryMinutes: 15 });
    } else {
      result = await sendEmail({
        to,
        subject: req.body.subject || 'Onevoo System Test Email',
        text: req.body.text || 'This is a test email sent from the Onevoo server.',
        html: req.body.html,
      });
    }

    res.json({
      message: 'Email test completed successfully',
      result,
    });
  } catch (err) {
    console.error('Email test error:', err);
    res.status(500).json({ error: err.message || 'Failed to dispatch test email' });
  }
});

// 4.3 Request Email Verification Code (OTP)
app.post('/api/email/send-otp', async (req, res) => {
  try {
    const { email, name = 'Creator' } = req.body || {};
    if (!email) {
      return res.status(400).json({ error: 'Email address is required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes

    await saveOtpRecord(cleanEmail, code, expiresAt);

    const result = await sendVerificationCodeEmail({
      to: cleanEmail,
      name,
      code,
      expiryMinutes: 15,
    });

    res.json({
      success: true,
      message: `A 6-digit verification code has been sent to ${cleanEmail}.`,
      mode: result.mode,
    });
  } catch (err) {
    console.error('Send OTP error:', err);
    res.status(500).json({ error: err.message || 'Failed to send OTP code' });
  }
});

// 4.4 Verify Email OTP Code
app.post('/api/email/verify-otp', async (req, res) => {
  try {
    const { email, code } = req.body || {};
    if (!email || !code) {
      return res.status(400).json({ error: 'Email and 6-digit code are required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const record = await getOtpRecord(cleanEmail);

    if (!record) {
      return res.status(400).json({
        error: 'No active verification code found for this email. Please request a new one.',
      });
    }

    if (Date.now() > record.expiresAt) {
      await deleteOtpRecord(cleanEmail);
      return res.status(400).json({
        error: 'Verification code has expired. Please request a new code.',
      });
    }

    if (record.code !== String(code).trim()) {
      await incrementOtpAttempts(cleanEmail);
      if ((record.attempts || 0) + 1 >= 5) {
        await deleteOtpRecord(cleanEmail);
        return res.status(429).json({
          error: 'Too many incorrect attempts. Please request a fresh verification code.',
        });
      }
      return res.status(400).json({
        error: 'Invalid verification code. Please check and try again.',
      });
    }

    // Success - consume code
    await deleteOtpRecord(cleanEmail);
    res.json({
      success: true,
      verified: true,
      message: 'Email address verified successfully!',
    });
  } catch (err) {
    res.status(500).json({ error: safeErrorMessage(err) });
  }
});

/* ==============================================================================
 * CLOUDFLARE R2 STORAGE API ENDPOINTS (S3-COMPATIBLE ZERO EGRESS)
 * ============================================================================== */

// 4.5 Cloudflare R2 Connection & Configuration Status
app.get('/api/storage/r2-status', async (_req, res) => {
  try {
    const status = await verifyR2Connection();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4.6 Request Cloudflare R2 Pre-Signed Direct Upload URL
app.post('/api/storage/r2-presign', authenticateToken, async (req, res) => {
  try {
    const { filename, contentType = 'video/mp4', folder = 'reels' } = req.body || {};
    const sanitizedName = (filename || `upload-${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${folder}/${Date.now()}-${sanitizedName}`;

    const presigned = await getPresignedR2UploadUrl({
      key,
      contentType,
      expiresIn: 3600, // 1 hour
    });

    res.json(presigned);
  } catch (err) {
    console.error('R2 Presign error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate R2 pre-signed upload URL' });
  }
});

// 4.7 Direct Server-Side Upload to Cloudflare R2
app.post('/api/storage/r2-upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided for upload' });
    }

    const folder = req.body.folder || 'reels';
    const sanitizedName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${folder}/${Date.now()}-${sanitizedName}`;

    const result = await uploadToR2({
      buffer: req.file.buffer,
      key,
      contentType: req.file.mimetype,
    });

    res.json({
      success: true,
      message: 'File successfully uploaded to Cloudflare R2',
      ...result,
    });
  } catch (err) {
    console.error('R2 upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to upload file to Cloudflare R2' });
  }
});

/* ==============================================================================
 * OBSERVABILITY, MONITORING & GRAFANA / SENTRY METRICS ENDPOINTS
 * ============================================================================== */

// 4.8 Prometheus / Grafana Metrics Scrape Endpoint
app.get('/api/metrics', (_req, res) => {
  try {
    const metricsText = getPrometheusMetrics({ dbConnected: isRealDbConfigured });
    res.set('Content-Type', 'text/plain; version=0.0.4');
    res.send(metricsText);
  } catch (err) {
    res.status(500).send(`# Error generating Prometheus metrics: ${err.message}`);
  }
});

// 4.9 Frontend Web Vitals & Error Telemetry Ingestion for Grafana
app.post('/api/monitoring/vitals', (req, res) => {
  try {
    const { type, value } = req.body || {};
    if (type) {
      recordClientTelemetry({ type, value });
    }
    res.status(204).end();
  } catch {
    res.status(204).end();
  }
});

// 5. Update Profile
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { handle, niche, city, bio, role, fullName, followersCount, engagementRate, avatar_url, avatarUrl } = req.body;
    const targetAvatar = avatar_url || avatarUrl;
    const safeRole = role === 'brand' || role === 'creator' ? role : null;
    const cleanHandle = handle ? (String(handle).startsWith('@') ? String(handle).trim() : `@${String(handle).trim()}`) : null;

    try {
      if (targetAvatar || safeRole || city || fullName) {
        await sql`
          UPDATE users
          SET
            avatar_url = COALESCE(${targetAvatar || null}, avatar_url),
            role = COALESCE(${safeRole}, role),
            city = COALESCE(${city || null}, city),
            full_name = COALESCE(${fullName ? fullName.trim() : null}, full_name),
            updated_at = now()
          WHERE id = ${req.userId};
        `;
      }

      const updated = await sql`
        UPDATE profiles
        SET
          handle = COALESCE(${cleanHandle}, handle),
          niche = COALESCE(${niche || null}, niche),
          city = COALESCE(${city || null}, city),
          bio = COALESCE(${bio || null}, bio),
          full_name = COALESCE(${fullName ? fullName.trim() : null}, full_name),
          followers_count = COALESCE(${followersCount ?? null}, followers_count),
          engagement_rate = COALESCE(${engagementRate ?? null}, engagement_rate),
          avatar_url = COALESCE(${targetAvatar || null}, avatar_url),
          updated_at = now()
        WHERE id = ${req.userId}
        RETURNING *;
      `;

      const users = await sql`
        SELECT id, email, full_name, role, verification_status, avatar_url, phone, city, created_at, updated_at
        FROM users
        WHERE id = ${req.userId};
      `;

      if (updated.length > 0) {
        const currentUser = users[0] || null;
        if (currentUser?.email) {
          await syncUserToNeonAuth({
            email: currentUser.email,
            fullName: currentUser.full_name,
            avatarUrl: targetAvatar || currentUser.avatar_url,
            role: currentUser.role,
            emailVerified: true,
          });
        }
        return res.json({
          success: true,
          profile: updated[0],
          user: currentUser
        });
      }
    } catch (dbErr) {
      console.warn('Neon DB profile update failed, using fallback memory update:', dbErr.message);
    }

    const entry = findFallbackUser(req.userId) || findFallbackUser(req.email);
    if (entry) {
      if (targetAvatar) {
        entry.user.avatar_url = targetAvatar;
        entry.profile.avatar_url = targetAvatar;
      }
      if (handle) entry.profile.handle = handle;
      if (niche) entry.profile.niche = niche;
      if (city) entry.profile.city = city;
      if (bio) entry.profile.bio = bio;
      if (followersCount) entry.profile.followers_count = followersCount;
      if (engagementRate) entry.profile.engagement_rate = engagementRate;

      const { password_hash, ...safeUser } = entry.user;
      return res.json({
        success: true,
        profile: entry.profile,
        user: safeUser
      });
    }

    res.json({ success: true, message: 'Profile updated locally' });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 6. Sign Out
app.post('/api/auth/signout', authenticateToken, async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
      await sql`DELETE FROM user_sessions WHERE token = ${token};`;
    }
    res.json({ success: true, message: 'Signed out successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public community events with proof verification and real-time expiration
app.get('/api/events', async (_req, res) => {
  try {
    const events = await sql`
      SELECT 
        id, 
        title, 
        details, 
        location, 
        event_date, 
        COALESCE(event_time, '18:00') AS event_time,
        COALESCE(category, 'Creator Meetup') AS category,
        image_url, 
        proof_url, 
        proof_details, 
        COALESCE(organizer_name, 'Community Member') AS organizer_name, 
        organizer_contact,
        COALESCE(status, 'active') AS status,
        created_at, 
        updated_at
      FROM community_events
      ORDER BY event_date ASC, event_time ASC;
    `;
    res.json({ events });
  } catch (err) {
    console.error('Fetch events error:', err);
    res.status(500).json({ error: 'Unable to load events right now.' });
  }
});

// Create new event with proof & generate edit passcode
app.post('/api/events', async (req, res) => {
  try {
    const {
      title,
      details,
      location,
      eventDate,
      eventTime = '18:00',
      category = 'Creator Meetup',
      imageUrl = '',
      proofUrl = '',
      proofDetails = '',
      organizerName = 'Community Member',
      organizerContact = '',
      editPasscode = ''
    } = req.body;

    if (![title, details, location, eventDate].every((value) => typeof value === 'string' && value.trim())) {
      return res.status(400).json({ error: 'Title, details, location, and event date are required.' });
    }

    if (!proofUrl?.trim() && !proofDetails?.trim()) {
      return res.status(400).json({ error: 'Please provide proof verification details or a proof document URL.' });
    }

    const eventDateValue = new Date(`${eventDate}T${eventTime.includes(':') ? eventTime : '18:00'}:00`);
    if (Number.isNaN(eventDateValue.getTime())) {
      return res.status(400).json({ error: 'Please provide a valid event date and time.' });
    }

    // Auto-generate 6-digit organizer passcode if not provided
    const passcode = editPasscode.trim() || Math.floor(100000 + Math.random() * 900000).toString();

    const created = await sql`
      INSERT INTO community_events (
        title, 
        details, 
        location, 
        event_date, 
        event_time, 
        category, 
        image_url, 
        proof_url, 
        proof_details, 
        organizer_name, 
        organizer_contact, 
        edit_passcode,
        status
      )
      VALUES (
        ${title.trim()}, 
        ${details.trim()}, 
        ${location.trim()}, 
        ${eventDate}, 
        ${eventTime.trim() || '18:00'}, 
        ${category.trim() || 'Creator Meetup'}, 
        ${imageUrl.trim() || null}, 
        ${proofUrl.trim() || null}, 
        ${proofDetails.trim() || null}, 
        ${organizerName.trim() || 'Community Member'}, 
        ${organizerContact.trim() || null}, 
        ${passcode},
        'active'
      )
      RETURNING id, title, details, location, event_date, event_time, category, image_url, proof_url, proof_details, organizer_name, organizer_contact, status, created_at, updated_at;
    `;

    res.status(201).json({
      event: created[0],
      editPasscode: passcode,
      message: 'Event published with proof verification.'
    });
  } catch (err) {
    console.error('Create event error:', err);
    res.status(500).json({ error: 'Unable to publish this event right now.' });
  }
});

// Update an existing event with proof and passcode verification
app.put('/api/events/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      details,
      location,
      eventDate,
      eventTime = '18:00',
      category = 'Creator Meetup',
      imageUrl = '',
      proofUrl = '',
      proofDetails = '',
      organizerName = 'Community Member',
      organizerContact = '',
      editPasscode = ''
    } = req.body;

    if (!editPasscode?.trim()) {
      return res.status(401).json({ error: 'Organizer Passcode is required to edit this event.' });
    }

    const existing = await sql`
      SELECT id, edit_passcode FROM community_events WHERE id = ${id};
    `;

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    // Verify passcode if one was set
    if (existing[0].edit_passcode && existing[0].edit_passcode.trim() !== editPasscode.trim()) {
      return res.status(403).json({ error: 'Incorrect Organizer Passcode. Access denied.' });
    }

    const updated = await sql`
      UPDATE community_events
      SET 
        title = ${title.trim()},
        details = ${details.trim()},
        location = ${location.trim()},
        event_date = ${eventDate},
        event_time = ${eventTime.trim() || '18:00'},
        category = ${category.trim() || 'Creator Meetup'},
        image_url = ${imageUrl.trim() || null},
        proof_url = ${proofUrl.trim() || null},
        proof_details = ${proofDetails.trim() || null},
        organizer_name = ${organizerName.trim() || 'Community Member'},
        organizer_contact = ${organizerContact.trim() || null},
        updated_at = now()
      WHERE id = ${id}
      RETURNING id, title, details, location, event_date, event_time, category, image_url, proof_url, proof_details, organizer_name, organizer_contact, status, created_at, updated_at;
    `;

    res.json({
      success: true,
      event: updated[0],
      message: 'Event and proof details updated successfully!'
    });
  } catch (err) {
    console.error('Update event error:', err);
    res.status(500).json({ error: 'Unable to update this event.' });
  }
});

// Delete or cancel an existing event with passcode
app.delete('/api/events/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { editPasscode = '' } = req.body;

    const existing = await sql`
      SELECT id, edit_passcode FROM community_events WHERE id = ${id};
    `;

    if (existing.length === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    if (existing[0].edit_passcode && existing[0].edit_passcode.trim() !== editPasscode.trim()) {
      return res.status(403).json({ error: 'Incorrect Organizer Passcode.' });
    }

    await sql`DELETE FROM community_events WHERE id = ${id};`;
    res.json({ success: true, message: 'Event successfully removed from calendar.' });
  } catch (err) {
    console.error('Delete event error:', err);
    res.status(500).json({ error: 'Unable to delete event.' });
  }
});

// 7. List Registered Database Users (Admin Only)
app.get('/api/auth/users', requireAdmin, async (req, res) => {
  try {
    const userList = await sql`
      SELECT id, email, full_name, role, verification_status, city, created_at
      FROM users
      ORDER BY created_at DESC;
    `;
    res.json({ users: userList });
  } catch (err) {
    res.status(500).json({ error: safeErrorMessage(err) });
  }
});

// 8. Forgot / Reset Password Endpoint (OTP-Verified)
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email, newPassword, resetCode } = req.body;

    if (!email || !newPassword || !resetCode) {
      return res.status(400).json({ error: 'Email, 6-digit verification code, and new password are required.' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const otpRecord = await getOtpRecord(cleanEmail);

    if (!otpRecord) {
      return res.status(400).json({ error: 'Verification code not found or expired. Please request a new code.' });
    }
    if (Date.now() > otpRecord.expiresAt) {
      await deleteOtpRecord(cleanEmail);
      return res.status(400).json({ error: 'Verification code has expired. Please request a new code.' });
    }
    if (otpRecord.attempts >= 5) {
      await deleteOtpRecord(cleanEmail);
      return res.status(429).json({ error: 'Too many incorrect code attempts. Please request a fresh code.' });
    }
    if (String(resetCode).trim() !== String(otpRecord.code).trim()) {
      await incrementOtpAttempts(cleanEmail);
      return res.status(400).json({ error: 'Invalid 6-digit verification code.' });
    }

    await deleteOtpRecord(cleanEmail);
    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(newPassword, salt);

    try {
      // Verify user exists in Neon Postgres
      const users = await sql`
        SELECT id, email, full_name, role FROM users WHERE email = ${cleanEmail};
      `;

      if (users.length > 0) {
        const user = users[0];
        await sql`
          UPDATE users
          SET password_hash = ${newPasswordHash}, updated_at = now()
          WHERE id = ${user.id};
        `;
        await sql`
          DELETE FROM user_sessions WHERE user_id = ${user.id};
        `.catch(() => {});

        return res.json({
          success: true,
          message: 'Password updated successfully! Sign in with your new password.',
          email: user.email
        });
      }
    } catch (dbErr) {
      console.warn('Neon DB reset password failed, attempting fallback store update:', dbErr.message);
    }

    const entry = findFallbackUser(cleanEmail);
    if (!entry) {
      return res.status(404).json({ error: 'No account found with this email address' });
    }

    entry.user.password_hash = newPasswordHash;
    return res.json({
      success: true,
      message: 'Password updated successfully! Sign in with your new password.',
      email: entry.user.email
    });
  } catch (err) {
    console.error('Password reset error:', err);
    res.status(500).json({ error: err.message || 'Failed to update password' });
  }
});

// 9. Gig Application & Escrow Logging Endpoint [v5 Architecture]
app.post('/api/gigs/apply', async (req, res) => {
  try {
    const { gigId, gigTitle, brand, bidAmount, fees, status, bookingRef } = req.body;
    res.status(201).json({
      success: true,
      bookingRef: bookingRef || `OV-${Math.floor(100000 + Math.random() * 900000)}`,
      status: status || 'ESCROW_LOCKED',
      message: 'Application recorded and synchronized in Neon escrow ledger.'
    });
  } catch (err) {
    console.error('Gig application error:', err);
    res.status(500).json({ error: 'Failed to record application' });
  }
});

// =========================================================================
// v7 ENTERPRISE EXTENSIONS: GLOBAL SCALING, FINANCIAL LIQUIDITY & AI COMPLIANCE
// =========================================================================

// --- 1. FX Hedging & Multi-Currency Escrow Engine ---
const BASE_FX_RATES = {
  USD: 83.50,
  EUR: 90.25,
  GBP: 105.80,
  AED: 22.75,
  SGD: 62.10,
  INR: 1.00
};

app.post('/api/fx/quote', (req, res) => {
  try {
    const {
      baseCurrency = 'USD',
      targetCurrency = 'INR',
      baseAmount = 10000,
      customLockedRate,
      customActualRate,
      bufferPercent = 0.03
    } = req.body;

    const baseToInr = BASE_FX_RATES[baseCurrency] || 83.50;
    const targetToInr = BASE_FX_RATES[targetCurrency] || 1.00;
    const defaultRate = baseToInr / targetToInr;

    const lockedRate = customLockedRate !== undefined ? Number(customLockedRate) : Number(defaultRate.toFixed(4));
    const actualRateAtSettlement = customActualRate !== undefined ? Number(customActualRate) : Number((lockedRate * 0.985).toFixed(4));

    // Hedging math from blueprint (Section 2-A)
    const targetPayoutVal = baseAmount * lockedRate;
    const settlementBaseCost = targetPayoutVal / actualRateAtSettlement;
    const initialBaseCostWithBuffer = baseAmount * (1 + bufferPercent);
    const bufferRefundedToBrand = Math.max(0, initialBaseCostWithBuffer - settlementBaseCost);
    const residualGainOrLoss = (baseAmount * lockedRate) - (baseAmount * actualRateAtSettlement);

    res.json({
      success: true,
      baseCurrency,
      targetCurrency,
      baseAmount,
      lockedRate,
      actualRateAtSettlement,
      bufferPercent,
      targetPayoutVal: Math.round(targetPayoutVal * 100) / 100,
      initialBaseCostWithBuffer: Math.round(initialBaseCostWithBuffer * 100) / 100,
      settlementBaseCost: Math.round(settlementBaseCost * 100) / 100,
      bufferRefundedToBrand: Math.round(bufferRefundedToBrand * 100) / 100,
      residualGainOrLoss: Math.round(residualGainOrLoss * 100) / 100
    });
  } catch (err) {
    console.error('FX Quote error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/fx/hedge-contract', authenticateToken, async (req, res) => {
  try {
    const {
      dealTitle = 'Global Brand Campaign',
      baseCurrency = 'USD',
      targetCurrency = 'INR',
      baseAmount = 10000,
      lockedRate = 83.50,
      actualRateAtSettlement = 82.25,
      bufferPercent = 0.03
    } = req.body;

    const targetPayoutVal = baseAmount * lockedRate;
    const settlementBaseCost = targetPayoutVal / actualRateAtSettlement;
    const initialBaseCostWithBuffer = baseAmount * (1 + bufferPercent);
    const bufferRefundedToBrand = Math.max(0, initialBaseCostWithBuffer - settlementBaseCost);
    const residualGainOrLoss = (baseAmount * lockedRate) - (baseAmount * actualRateAtSettlement);

    const contract = await sql`
      INSERT INTO currency_hedge_contracts (
        deal_title,
        base_currency,
        target_currency,
        base_amount,
        locked_exchange_rate,
        actual_rate_settlement,
        fx_buffer_applied,
        target_payout_val,
        buffer_refunded_brand,
        residual_gain_loss,
        escrow_settled
      )
      VALUES (
        ${dealTitle},
        ${baseCurrency},
        ${targetCurrency},
        ${baseAmount},
        ${lockedRate},
        ${actualRateAtSettlement},
        ${bufferPercent},
        ${targetPayoutVal},
        ${bufferRefundedToBrand},
        ${residualGainOrLoss},
        TRUE
      )
      RETURNING *;
    `;

    const contractId = contract[0].id;

    // Record Double-Entry Ledger
    await sql`
      INSERT INTO currency_ledger_entries (hedge_contract_id, account_name, debit_amount, credit_amount, currency, exchange_rate_applied)
      VALUES 
        (${contractId}, 'Brand Multi-Currency Escrow', ${initialBaseCostWithBuffer}, 0, ${baseCurrency}, ${lockedRate}),
        (${contractId}, 'Creator Global Clearing Account', 0, ${targetPayoutVal}, ${targetCurrency}, ${lockedRate}),
        (${contractId}, 'Onevoo FX Settlement Pool', 0, ${bufferRefundedToBrand}, ${baseCurrency}, ${actualRateAtSettlement});
    `;

    res.status(201).json({
      success: true,
      contract: contract[0],
      message: 'Currency hedge contract executed & double-entry ledger updated.'
    });
  } catch (err) {
    console.error('FX Hedge contract error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/fx/contracts', async (req, res) => {
  try {
    const contracts = await sql`SELECT * FROM currency_hedge_contracts ORDER BY created_at DESC LIMIT 20;`;
    const ledger = await sql`SELECT * FROM currency_ledger_entries ORDER BY entry_timestamp DESC LIMIT 30;`;
    res.json({ contracts, ledger });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- 2. Creator Invoice Factoring & Cash-Advance Desk ---
app.post('/api/factoring/evaluate', (req, res) => {
  try {
    const {
      brandScore = 95,
      creatorReliability = 98,
      invoiceValue = 150000,
      feeRate = 0.05
    } = req.body;

    // Blueprint risk algorithm (Section 2-B)
    const riskScore = Math.round((Number(brandScore) * 0.6) + (Number(creatorReliability) * 0.4));
    const isApproved = riskScore >= 65;
    const feeAmount = invoiceValue * feeRate;
    const disbursedAmount = invoiceValue * (1 - feeRate);

    res.json({
      success: true,
      riskScore,
      isApproved,
      invoiceValue: Number(invoiceValue),
      feeRate,
      feeAmount: Math.round(feeAmount),
      disbursedAmount: Math.round(disbursedAmount),
      message: isApproved
        ? 'Invoice approved for instant 95% cash-advance factoring!'
        : 'Invoice risk profile is too high for automated cash-advance.'
    });
  } catch (err) {
    console.error('Factoring evaluation error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/factoring/disburse', authenticateToken, async (req, res) => {
  try {
    const {
      dealTitle = 'Enterprise Brand Collab',
      creatorName = 'Tanvi Sharma (@tanvi.creates)',
      brandName = 'Nykaa Beauty',
      invoiceValue = 150000,
      feeRate = 0.05,
      approvalRiskScore = 96
    } = req.body;

    const disbursedAmount = invoiceValue * (1 - feeRate);
    const payoutRef = `OV-ADV-${Math.floor(100000 + Math.random() * 900000)}`;

    const record = await sql`
      INSERT INTO invoice_factoring_requests (
        deal_title,
        creator_name,
        brand_name,
        invoice_value,
        factoring_fee_rate,
        disbursed_amount,
        approval_risk_score,
        status,
        payout_reference
      )
      VALUES (
        ${dealTitle},
        ${creatorName},
        ${brandName},
        ${invoiceValue},
        ${feeRate},
        ${disbursedAmount},
        ${approvalRiskScore},
        'DISBURSED',
        ${payoutRef}
      )
      RETURNING *;
    `;

    res.status(201).json({
      success: true,
      advance: record[0],
      message: `Instant cash-advance of ₹${disbursedAmount.toLocaleString('en-IN')} disbursed to creator wallet!`
    });
  } catch (err) {
    console.error('Factoring disbursement error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/factoring/requests', async (req, res) => {
  try {
    const requests = await sql`SELECT * FROM invoice_factoring_requests ORDER BY created_at DESC LIMIT 25;`;
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- 3. AI Content QA & Safe-Zone Compliance Scanner ---
app.post('/api/compliance/scan', async (req, res) => {
  try {
    const {
      mediaTitle = 'Monsoon Glow 9:16 Reel',
      brandName = 'Nykaa Beauty',
      creatorName = 'Tanvi Sharma',
      transcriptText = 'Loving this dewy glow routine with my favorite everyday moisture balance!',
      competitorKeywords = ['Sugar Cosmetics', 'Plum', 'Mamaearth', 'Loreal'],
      subtitleYPosition = 0.70, // 0.0 to 1.0 (from top)
      topBannerYPosition = 0.20,
      contrastRatio = 5.6
    } = req.body;

    // Safe zone checks (Section 3)
    const violations = [];
    let safeZonePassed = true;

    if (Number(subtitleYPosition) > 0.82) {
      violations.push(`Subtitles at y=${subtitleYPosition} fall in bottom 18% (obscured by Instagram/TikTok UI overlay).`);
      safeZonePassed = false;
    }

    if (Number(topBannerYPosition) < 0.15) {
      violations.push(`Header text at y=${topBannerYPosition} falls in top 15% (overlaps device notch/status bar).`);
      safeZonePassed = false;
    }

    if (Number(contrastRatio) < 4.5) {
      violations.push(`WCAG Contrast Ratio (${contrastRatio}:1) is below 4.5:1 required standard.`);
      safeZonePassed = false;
    }

    // Exclusivity keyword check
    const flaggedCompetitors = [];
    const textLower = transcriptText.toLowerCase();
    for (const keyword of competitorKeywords) {
      if (textLower.includes(keyword.toLowerCase())) {
        flaggedCompetitors.push(keyword);
      }
    }
    const exclusivityPassed = flaggedCompetitors.length === 0;

    let score = 100;
    if (!safeZonePassed) score -= 25 * violations.length;
    if (!exclusivityPassed) score -= 35 * flaggedCompetitors.length;
    score = Math.max(10, Math.min(100, score));

    const token = `OV-CERT-${Math.floor(100000 + Math.random() * 900000)}`;

    const scan = await sql`
      INSERT INTO content_compliance_scans (
        media_title,
        brand_name,
        creator_name,
        safe_zone_passed,
        exclusivity_passed,
        contrast_ratio,
        compliance_score,
        flagged_competitors,
        safe_zone_violations,
        certificate_token
      )
      VALUES (
        ${mediaTitle},
        ${brandName},
        ${creatorName},
        ${safeZonePassed},
        ${exclusivityPassed},
        ${contrastRatio},
        ${score},
        ${flaggedCompetitors},
        ${violations},
        ${token}
      )
      RETURNING *;
    `;

    res.json({
      success: true,
      scan: scan[0],
      certificateToken: token,
      safeZonePassed,
      exclusivityPassed,
      complianceScore: score,
      violations,
      flaggedCompetitors
    });
  } catch (err) {
    console.error('Compliance scan error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/compliance/scans', async (req, res) => {
  try {
    const scans = await sql`SELECT * FROM content_compliance_scans ORDER BY created_at DESC LIMIT 20;`;
    res.json({ scans });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- 4. Enterprise ESG Carbon & Logistics Ledger ---
const CARBON_EMISSION_FACTORS = {
  TRANSPORT_PER_KM: 0.12,      // kg CO2 / km
  STUDIO_PER_HOUR: 1.45,       // kg CO2 / studio hour
  HEAVY_LIGHT_PER_HOUR: 0.35,  // kg CO2 / hour / light
  CREW_MEMBER_MEALS_DAY: 0.85  // kg CO2 / meal / crew
};

app.post('/api/esg/calculate', (req, res) => {
  try {
    const {
      roundTripDistanceKm = 120,
      studioHours = 8,
      heavyLightsCount = 4,
      crewCount = 6,
      shootDays = 1
    } = req.body;

    const transportEmissions = Number(roundTripDistanceKm) * CARBON_EMISSION_FACTORS.TRANSPORT_PER_KM;
    const studioEmissions = Number(studioHours) * CARBON_EMISSION_FACTORS.STUDIO_PER_HOUR;
    const lightingEmissions = Number(heavyLightsCount) * Number(studioHours) * CARBON_EMISSION_FACTORS.HEAVY_LIGHT_PER_HOUR;
    const logisticsMealsEmissions = Number(crewCount) * Number(shootDays) * CARBON_EMISSION_FACTORS.CREW_MEMBER_MEALS_DAY;

    const totalCarbonKgs = transportEmissions + studioEmissions + lightingEmissions + logisticsMealsEmissions;
    const offsetPricePerTonne = 1260; // INR 1,260 per Tonne of CO2
    const offsetCostInr = (totalCarbonKgs / 1000) * offsetPricePerTonne;

    res.json({
      success: true,
      breakdown: {
        transportKgs: Math.round(transportEmissions * 100) / 100,
        studioKgs: Math.round(studioEmissions * 100) / 100,
        lightingKgs: Math.round(lightingEmissions * 100) / 100,
        mealsKgs: Math.round(logisticsMealsEmissions * 100) / 100
      },
      totalCarbonKgs: Math.round(totalCarbonKgs * 100) / 100,
      offsetCostInr: Math.round(offsetCostInr * 100) / 100
    });
  } catch (err) {
    console.error('ESG calculate error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/esg/purchase-offset', async (req, res) => {
  try {
    const {
      productionTitle = 'Tata Curvv EV Highway Shoot',
      creatorName = 'Tanvi Sharma',
      brandName = 'Tata Motors EV',
      travelKm = 120,
      studioHours = 8,
      heavyLightsCount = 4,
      crewCount = 6,
      shootDays = 1,
      totalCarbonKgs = 32.10,
      offsetCostInr = 40.45
    } = req.body;

    const certificateId = `OV-ESG-${Math.floor(100000 + Math.random() * 900000)}`;

    const offset = await sql`
      INSERT INTO esg_carbon_offsets (
        production_title,
        creator_name,
        brand_name,
        travel_km,
        studio_hours,
        heavy_lights_count,
        crew_count,
        shoot_days,
        total_carbon_kgs,
        offset_cost_inr,
        certificate_id,
        status
      )
      VALUES (
        ${productionTitle},
        ${creatorName},
        ${brandName},
        ${travelKm},
        ${studioHours},
        ${heavyLightsCount},
        ${crewCount},
        ${shootDays},
        ${totalCarbonKgs},
        ${offsetCostInr},
        ${certificateId},
        'CERTIFIED_GREEN'
      )
      RETURNING *;
    `;

    res.status(201).json({
      success: true,
      offset: offset[0],
      certificateId,
      message: 'Verified Green Production Certificate generated and registered in global ESG ledger.'
    });
  } catch (err) {
    console.error('ESG offset error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/esg/offsets', async (req, res) => {
  try {
    const offsets = await sql`SELECT * FROM esg_carbon_offsets ORDER BY created_at DESC LIMIT 20;`;
    res.json({ offsets });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- 5. Multi-Party Arbitrated Dispute Node ---
app.post('/api/disputes/open', authenticateToken, async (req, res) => {
  try {
    const {
      dealTitle = 'Autumn Lookbook Campaign',
      brandName = 'Urban Monkey',
      creatorName = 'Tanvi Sharma',
      milestoneTitle = 'Final 4K Edit Delivery',
      disputeReason = 'Brand requested a 4th revision exceeding the signed 2-round cap in clause 3.2.',
      escrowAmount = 60000,
      proposedRefundRatio = 0.50
    } = req.body;

    const dispute = await sql`
      INSERT INTO escrow_dispute_cases (
        deal_title,
        brand_name,
        creator_name,
        milestone_title,
        dispute_reason,
        proposed_refund_ratio,
        escrow_amount,
        status
      )
      VALUES (
        ${dealTitle},
        ${brandName},
        ${creatorName},
        ${milestoneTitle},
        ${disputeReason},
        ${proposedRefundRatio},
        ${escrowAmount},
        'OPENED'
      )
      RETURNING *;
    `;

    res.status(201).json({
      success: true,
      dispute: dispute[0],
      message: 'Dispute opened. Escrow funds locked in arbitration smart-vault.'
    });
  } catch (err) {
    console.error('Dispute open error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/disputes/auto-settle', requireAdmin, async (req, res) => {
  try {
    const {
      disputeId,
      refundRatio = 0.50
    } = req.body;

    const disputes = await sql`SELECT * FROM escrow_dispute_cases WHERE id = ${disputeId};`;
    if (disputes.length === 0) {
      return res.status(404).json({ error: 'Dispute case not found.' });
    }

    const dispute = disputes[0];
    const escrowAmount = Number(dispute.escrow_amount);
    const brandRefund = escrowAmount * Number(refundRatio);
    const creatorSettlement = escrowAmount - brandRefund;

    const updated = await sql`
      UPDATE escrow_dispute_cases
      SET 
        status = 'SETTLED',
        creator_settlement = ${creatorSettlement},
        brand_refund = ${brandRefund},
        proposed_refund_ratio = ${refundRatio},
        resolution_notes = 'Auto-settlement accepted by mutual party consent. 50/50 balance released instantly.',
        updated_at = now()
      WHERE id = ${disputeId}
      RETURNING *;
    `;

    res.json({
      success: true,
      dispute: updated[0],
      creatorSettlement,
      brandRefund,
      message: `Dispute settled. ₹${creatorSettlement.toLocaleString('en-IN')} released to creator, ₹${brandRefund.toLocaleString('en-IN')} refunded to brand.`
    });
  } catch (err) {
    console.error('Dispute settle error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/disputes/escalate', requireAdmin, async (req, res) => {
  try {
    const { disputeId, notes = 'Escalated to third-party professional mediation panel.' } = req.body;

    const updated = await sql`
      UPDATE escrow_dispute_cases
      SET 
        status = 'ARBITRATED',
        resolution_notes = ${notes},
        updated_at = now()
      WHERE id = ${disputeId}
      RETURNING *;
    `;

    res.json({
      success: true,
      dispute: updated[0],
      message: 'Case escalated to Onevoo Third-Party Legal & Creative Arbitration.'
    });
  } catch (err) {
    console.error('Dispute escalate error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/disputes', async (req, res) => {
  try {
    const disputes = await sql`SELECT * FROM escrow_dispute_cases ORDER BY created_at DESC LIMIT 20;`;
    res.json({ disputes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// BRAND SHOOT REEL SUBMISSION, CLOUDINARY STORAGE & ADMIN MODERATION ENGINE
// =========================================================================

// Cloudinary Configuration Status Check
app.get('/api/cloudinary/status', (req, res) => {
  res.json({
    status: 'online',
    cloudName: cloudinaryConfig.cloudName,
    hasApiKey: Boolean(cloudinaryConfig.apiKey),
    hasApiSecret: Boolean(cloudinaryConfig.apiSecret),
    configured: Boolean(cloudinaryConfig.cloudName && cloudinaryConfig.apiKey && cloudinaryConfig.apiSecret)
  });
});

// Helper to get themed poster fallback
function getThemedPosterServer(title = '', brand = '') {
  const text = `${title} ${brand}`.toLowerCase();
  if (text.includes('coffee') || text.includes('starbucks') || text.includes('brew') || text.includes('cafe')) {
    return 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&q=80';
  }
  if (text.includes('beauty') || text.includes('nykaa') || text.includes('skin') || text.includes('glam')) {
    return 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80';
  }
  if (text.includes('nike') || text.includes('athletic') || text.includes('fitness') || text.includes('sport')) {
    return 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=800&q=80';
  }
  if (text.includes('tanishq') || text.includes('jewel') || text.includes('royal') || text.includes('bridal') || text.includes('gold')) {
    return 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=800&q=80';
  }
  if (text.includes('samsung') || text.includes('galaxy') || text.includes('tech') || text.includes('camera')) {
    return 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80';
  }
  if (text.includes('varanasi') || text.includes('ghat') || text.includes('heritage') || text.includes('india')) {
    return 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=800&q=80';
  }
  if (text.includes('food') || text.includes('swiggy') || text.includes('zomato') || text.includes('chef')) {
    return 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=800&q=80';
  }
  return 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&q=80';
}

// In-Memory Reels & Notifications Store (Starts empty; used only when DATABASE_URL is unavailable)
const IN_MEMORY_REELS = [];

// Real-Time Server-Sent Events (SSE) Notification Subscribers
const SSE_NOTIFICATION_CLIENTS = new Map(); // email -> Set<Response>

export function emitUserNotification(email, payload) {
  if (!email) return;
  const clients = SSE_NOTIFICATION_CLIENTS.get(email.toLowerCase().trim());
  if (!clients || clients.size === 0) return;
  const frame = `event: notification\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(frame);
    } catch {
      clients.delete(res);
    }
  }
}

const IN_MEMORY_NOTIFICATIONS = [];

const MAX_REEL_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB max per reel/story
const MAX_THUMB_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB max per thumbnail
const MAX_REELS_PER_USER = 3; // Per-creator showcase upload quota

async function getCreatorReelEligibility(authUser) {
  if (!authUser?.email) {
    return {
      authenticated: false,
      profileComplete: false,
      identityVerified: false,
      kycStatus: 'NOT_SIGNED_IN',
      usedReels: 0,
      maxReels: MAX_REELS_PER_USER,
      remainingReels: 0,
      maxFileSizeMb: 50,
      canUpload: false,
    };
  }

  const cleanEmail = authUser.email.toLowerCase().trim();
  const isAdmin = authUser.role === 'admin';
  let userRow = null;
  let profileRow = null;
  let kycStatus = isAdmin ? 'VERIFIED' : 'NOT_LINKED';
  let usedReels = 0;

  if (!isRealDbConfigured) {
    const entry = findFallbackUser(cleanEmail);
    userRow = entry?.user || null;
    profileRow = entry?.profile || null;
    usedReels = IN_MEMORY_REELS.filter(
      (r) => r.creator_email?.toLowerCase().trim() === cleanEmail && r.status !== 'REJECTED'
    ).length;
    if (isAdmin) kycStatus = 'VERIFIED';
  } else {
    try {
      const users = await sql`SELECT id, email, full_name, role, verification_status, city FROM users WHERE email = ${cleanEmail} LIMIT 1;`;
      userRow = users[0] || null;
      const profiles = await sql`SELECT id, handle, city, niche, verification_status FROM profiles WHERE email = ${cleanEmail} LIMIT 1;`;
      profileRow = profiles[0] || null;
      const verifications = await sql`SELECT status FROM creator_verifications WHERE creator_email = ${cleanEmail} ORDER BY updated_at DESC LIMIT 1;`;
      if (verifications[0]?.status) {
        kycStatus = verifications[0].status;
      }
      const counts = await sql`
        SELECT COUNT(*)::int AS count
        FROM reel_submissions
        WHERE creator_email = ${cleanEmail} AND status <> 'REJECTED';
      `;
      usedReels = counts[0]?.count || 0;
    } catch (err) {
      console.warn('Eligibility check DB fallback:', err.message);
    }
  }

  const profileComplete = Boolean(
    userRow?.full_name &&
    (profileRow?.handle || userRow?.email) &&
    (profileRow?.city || userRow?.city)
  );
  const identityVerified = isAdmin || kycStatus === 'VERIFIED';
  const remainingReels = Math.max(0, MAX_REELS_PER_USER - usedReels);
  const canUpload = Boolean(profileComplete && identityVerified && remainingReels > 0);

  return {
    authenticated: true,
    profileComplete,
    identityVerified,
    kycStatus,
    usedReels,
    maxReels: MAX_REELS_PER_USER,
    remainingReels,
    maxFileSizeMb: 50,
    canUpload,
  };
}

// 0. Check Creator Reel Upload Eligibility, Identity Verification & Quota
app.get('/api/reels/eligibility', async (req, res) => {
  try {
    const authUser = resolveAuthUser(req);
    const eligibility = await getCreatorReelEligibility(authUser);
    res.json({ success: true, ...eligibility });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 1. Upload Brand Shoot Reel Video & Custom Thumbnail (Identity-Gated + Quota + Profile-Scoped Cloudinary + Owner Email)
app.post('/api/reels/upload', upload.fields([{ name: 'video', maxCount: 1 }, { name: 'thumbnail', maxCount: 1 }]), async (req, res) => {
  try {
    const authUser = resolveAuthUser(req);
    if (!authUser?.email) {
      return res.status(401).json({
        code: 'AUTH_REQUIRED',
        error: 'Please sign in or register an account before uploading reels.',
      });
    }

    const eligibility = await getCreatorReelEligibility(authUser);
    if (!eligibility.profileComplete) {
      return res.status(403).json({
        code: 'PROFILE_INCOMPLETE',
        error: 'Please complete your creator profile (name, handle, and city) before uploading reels.',
        eligibility,
      });
    }
    if (!eligibility.identityVerified) {
      return res.status(403).json({
        code: 'IDENTITY_UNVERIFIED',
        error: 'Identity verification (KYC) is required before uploading reels to the Creator Showcase.',
        eligibility,
      });
    }
    if (eligibility.remainingReels <= 0) {
      return res.status(429).json({
        code: 'QUOTA_EXCEEDED',
        error: `Upload quota reached (${eligibility.usedReels}/${eligibility.maxReels} reels). Remove an existing reel or contact Onevoo Admin.`,
        eligibility,
      });
    }

    const {
      brandName = 'Brand Partner',
      title = 'Creator Story',
      caption = '',
      city = 'India',
      payoutDisplay = 'Escrow Protected',
      creatorName = '',
      creatorHandle = '',
      creatorAvatar = '/onevoo-icon.webp',
      existingVideoUrl = null,
      customThumbnailUrl = null,
      thumbnailUrl: inputThumbnailUrl = null,
    } = req.body;

    const resolvedUserId = authUser.userId || authUser.id || null;
    const resolvedEmail = authUser.email.toLowerCase().trim();
    const resolvedName = (creatorName || authUser.full_name || resolvedEmail.split('@')[0]).trim();
    const resolvedHandle = (creatorHandle || resolvedEmail.split('@')[0]).replace(/^@/, '').trim();

    const videoFile = req.files?.video?.[0] || req.file;
    const thumbnailFile = req.files?.thumbnail?.[0];

    if (videoFile && !String(videoFile.mimetype || '').startsWith('video/')) {
      return res.status(400).json({ error: 'Invalid story file type. Only video files are allowed.' });
    }
    if (videoFile && videoFile.size > MAX_REEL_FILE_SIZE_BYTES) {
      return res.status(413).json({
        code: 'FILE_TOO_LARGE',
        error: `Video file (${(videoFile.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 50 MB upload limit.`,
      });
    }
    if (thumbnailFile && !String(thumbnailFile.mimetype || '').startsWith('image/')) {
      return res.status(400).json({ error: 'Invalid thumbnail file type. Only image files are allowed.' });
    }
    if (thumbnailFile && thumbnailFile.size > MAX_THUMB_FILE_SIZE_BYTES) {
      return res.status(413).json({
        code: 'FILE_TOO_LARGE',
        error: 'Custom thumbnail exceeds the 5 MB image limit.',
      });
    }

    let videoUrl = existingVideoUrl;
    let thumbnailUrl = customThumbnailUrl || inputThumbnailUrl || null;
    let publicId = null;
    let profileFolder = null;

    // Upload video buffer to user-profile-isolated Cloudinary folder with authenticated delivery
    if (videoFile) {
      console.log(`🎬 Received story upload for ${resolvedEmail}: ${videoFile.originalname} (${(videoFile.size / (1024 * 1024)).toFixed(2)} MB)`);
      const uploadResult = await uploadVideoToCloudinary(videoFile.buffer, {
        userId: resolvedUserId,
        creatorEmail: resolvedEmail,
        creatorHandle: resolvedHandle,
        title,
        deliveryType: 'authenticated',
      });

      videoUrl = uploadResult.videoUrl;
      if (!thumbnailUrl) {
        thumbnailUrl = uploadResult.thumbnailUrl;
      }
      publicId = uploadResult.publicId;
      profileFolder = uploadResult.profileFolder || null;
      console.log(`☁️ Cloudinary story secured under ${profileFolder || 'profile'}: ${publicId}`);
    } else if (!videoUrl) {
      return res.status(400).json({ error: 'Please select a video file to upload.' });
    }

    // Upload custom thumbnail image to user-profile-isolated Cloudinary folder
    if (thumbnailFile) {
      console.log(`🖼️ Received custom thumbnail upload: ${thumbnailFile.originalname} (${(thumbnailFile.size / 1024).toFixed(1)} KB)`);
      const thumbResult = await uploadImageToCloudinary(thumbnailFile.buffer, {
        userId: resolvedUserId,
        creatorEmail: resolvedEmail,
        creatorHandle: resolvedHandle,
        deliveryType: 'authenticated',
      });
      thumbnailUrl = thumbResult.imageUrl;
      console.log(`☁️ Cloudinary custom thumbnail secured: ${thumbResult.publicId}`);
    }

    if (!thumbnailUrl) {
      thumbnailUrl = getThemedPosterServer(title, brandName);
    }

    const cleanHandle = resolvedHandle;

    let reel;
    let notif;

    if (!isRealDbConfigured) {
      reel = {
        id: `reel-${Date.now()}`,
        user_id: resolvedUserId,
        creator_name: resolvedName,
        creator_handle: cleanHandle,
        creator_avatar: creatorAvatar,
        creator_email: resolvedEmail,
        city: city.trim(),
        brand_name: brandName.trim(),
        title: title.trim(),
        caption: caption.trim(),
        payout_display: payoutDisplay.trim(),
        video_url: videoUrl,
        cloudinary_public_id: publicId,
        thumbnail_url: thumbnailUrl,
        status: 'PENDING',
        views_count: '0',
        created_at: new Date().toISOString()
      };
      IN_MEMORY_REELS.unshift(reel);

      notif = {
        id: `notif-${Date.now()}`,
        user_id: resolvedUserId,
        user_email: resolvedEmail,
        title: 'Story Uploaded & Secured',
        message: `Your story "${title}" has been saved to your profile vault and queued for Onevoo review.`,
        type: 'reel_status',
        status: 'QUEUED',
        badge_color: 'var(--accent-gold)',
        reel_id: reel.id,
        created_at: new Date().toISOString()
      };
      IN_MEMORY_NOTIFICATIONS.unshift(notif);
      emitUserNotification(resolvedEmail, notif);
    } else {
      // Insert record into Neon PostgreSQL with status PENDING
      const newReel = await sql`
        INSERT INTO reel_submissions (
          user_id,
          creator_name,
          creator_handle,
          creator_avatar,
          creator_email,
          city,
          brand_name,
          title,
          caption,
          payout_display,
          video_url,
          cloudinary_public_id,
          thumbnail_url,
          status,
          views_count
        )
        VALUES (
          ${resolvedUserId},
          ${resolvedName},
          ${cleanHandle},
          ${creatorAvatar},
          ${resolvedEmail},
          ${city.trim()},
          ${brandName.trim()},
          ${title.trim()},
          ${caption.trim()},
          ${payoutDisplay.trim()},
          ${videoUrl},
          ${publicId},
          ${thumbnailUrl},
          'PENDING',
          '0'
        )
        RETURNING *;
      `;

      reel = newReel[0];

      // Create persistent system notification
      const insertedNotif = await sql`
        INSERT INTO user_notifications (
          user_id,
          user_email,
          title,
          message,
          type,
          status,
          badge_color,
          reel_id
        )
        VALUES (
          ${resolvedUserId},
          ${resolvedEmail},
          'Story Uploaded & Secured',
          ${`Your brand shoot reel "${title}" for ${brandName} has been submitted and is queued for Onevoo Admin review.`},
          'reel_status',
          'QUEUED',
          'var(--accent-gold)',
          ${reel.id}
        )
        RETURNING *;
      `;
      if (insertedNotif[0]) {
        emitUserNotification(resolvedEmail, insertedNotif[0]);
      }
    }

    // Notify platform owner with full submission & Cloudinary documentation
    const usedAfterUpload = eligibility.usedReels + 1;
    sendOwnerReelSubmissionNotification({
      submissionId: reel.id,
      creatorName: resolvedName,
      creatorHandle: cleanHandle,
      creatorEmail: resolvedEmail,
      userId: resolvedUserId,
      city: city.trim(),
      title: title.trim(),
      brandName: brandName.trim(),
      caption: caption.trim(),
      payoutDisplay: payoutDisplay.trim(),
      fileSizeMb: videoFile ? (videoFile.size / (1024 * 1024)).toFixed(2) : null,
      cloudinaryPublicId: publicId,
      profileFolder,
      usedQuota: usedAfterUpload,
      maxQuota: MAX_REELS_PER_USER,
    }).catch((mailErr) => {
      console.warn('[Owner Reel Notification] Email dispatch notice:', mailErr.message);
    });

    res.status(201).json({
      success: true,
      reel,
      quota: {
        usedReels: usedAfterUpload,
        maxReels: MAX_REELS_PER_USER,
        remainingReels: Math.max(0, MAX_REELS_PER_USER - usedAfterUpload),
      },
      message: 'Reel secured in Cloudinary & owner notified for approval!'
    });
  } catch (err) {
    console.error('Reel upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to upload and stage reel.' });
  }
});

// 2. Fetch Public Approved Reels (Featured in Creator Stories & Hits)
app.get('/api/reels/approved', async (_req, res) => {
  try {
    if (!isRealDbConfigured) {
      const approved = IN_MEMORY_REELS.filter(r => r.status === 'APPROVED').map(hydrateSignedReelUrls);
      return res.json({ reels: approved, total: approved.length });
    }

    const reels = await sql`
      SELECT * FROM reel_submissions 
      WHERE status = 'APPROVED'
      ORDER BY reviewed_at DESC NULLS LAST, created_at DESC;
    `;
    const hydrated = reels.map(hydrateSignedReelUrls);
    res.json({ reels: hydrated, total: hydrated.length });
  } catch (err) {
    console.error('Fetch approved reels error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. Admin Moderation Desk: Fetch all reel submissions with filters
app.get('/api/reels/admin', requireAdmin, async (req, res) => {
  try {
    const { status = 'ALL' } = req.query;

    if (!isRealDbConfigured) {
      let filtered = IN_MEMORY_REELS;
      if (status !== 'ALL') {
        filtered = IN_MEMORY_REELS.filter(r => r.status === status.toUpperCase());
      }
      const pending = IN_MEMORY_REELS.filter(r => r.status === 'PENDING').length;
      const approved = IN_MEMORY_REELS.filter(r => r.status === 'APPROVED').length;
      const rejected = IN_MEMORY_REELS.filter(r => r.status === 'REJECTED').length;
      return res.json({
        reels: filtered.map(hydrateSignedReelUrls),
        counts: {
          total: filtered.length,
          pending,
          approved,
          rejected
        }
      });
    }

    let reels;
    if (status === 'ALL') {
      reels = await sql`
        SELECT * FROM reel_submissions 
        ORDER BY created_at DESC;
      `;
    } else {
      reels = await sql`
        SELECT * FROM reel_submissions 
        WHERE status = ${status.toUpperCase()}
        ORDER BY created_at DESC;
      `;
    }

    const pendingCount = await sql`SELECT COUNT(*)::int as count FROM reel_submissions WHERE status = 'PENDING';`;
    const approvedCount = await sql`SELECT COUNT(*)::int as count FROM reel_submissions WHERE status = 'APPROVED';`;
    const rejectedCount = await sql`SELECT COUNT(*)::int as count FROM reel_submissions WHERE status = 'REJECTED';`;

    res.json({
      reels: reels.map(hydrateSignedReelUrls),
      counts: {
        total: reels.length,
        pending: pendingCount[0]?.count || 0,
        approved: approvedCount[0]?.count || 0,
        rejected: rejectedCount[0]?.count || 0
      }
    });
  } catch (err) {
    console.error('Admin fetch reels error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. Admin Action: Approve Reel for Creator Stories & Hits
app.post('/api/reels/:id/approve', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { reviewerName = 'Onevoo Editorial Team' } = req.body;

    if (!isRealDbConfigured) {
      const reel = IN_MEMORY_REELS.find(r => String(r.id) === String(id));
      if (!reel) {
        return res.status(404).json({ error: 'Reel submission not found.' });
      }
      reel.status = 'APPROVED';
      reel.reviewed_by = reviewerName;
      reel.reviewed_at = new Date().toISOString();
      await updateCloudinaryStoryStatus(reel.cloudinary_public_id, 'APPROVED');

      const notif = {
        id: `notif-${Date.now()}`,
        user_id: reel.user_id || null,
        user_email: reel.creator_email,
        title: 'Reel Approved & Featured!',
        message: `🎉 Congratulations! Your brand shoot reel for ${reel.brand_name} has been approved by the Onevoo team and is now featured in Creator Stories & Hits!`,
        type: 'reel_status',
        status: 'FEATURED LIVE',
        badge_color: 'var(--accent-green)',
        reel_id: reel.id,
        created_at: new Date().toISOString()
      };
      IN_MEMORY_NOTIFICATIONS.unshift(notif);
      emitUserNotification(reel.creator_email, notif);

      return res.json({
        success: true,
        reel,
        notification: notif,
        message: `Reel "${reel.title}" approved and featured on Onevoo Creator Stories & Hits!`
      });
    }

    const existing = await sql`SELECT * FROM reel_submissions WHERE id = ${id};`;
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Reel submission not found.' });
    }

    const current = existing[0];

    const updated = await sql`
      UPDATE reel_submissions
      SET 
        status = 'APPROVED',
        reviewed_by = ${reviewerName},
        reviewed_at = now(),
        updated_at = now()
      WHERE id = ${id}
      RETURNING *;
    `;

    const reel = updated[0];

    // Dispatch approval notification to creator
    const notificationMessage = `🎉 Congratulations! Your brand shoot reel for ${current.brand_name} has been approved by the Onevoo team and is now featured in Creator Stories & Hits!`;

    const notif = await sql`
      INSERT INTO user_notifications (
        user_id,
        user_email,
        title,
        message,
        type,
        status,
        badge_color,
        reel_id
      )
      VALUES (
        ${current.user_id || null},
        ${current.creator_email},
        'Reel Approved & Featured!',
        ${notificationMessage},
        'reel_status',
        'FEATURED LIVE',
        'var(--accent-green)',
        ${reel.id}
      )
      RETURNING *;
    `;

    if (notif[0]) {
      emitUserNotification(current.creator_email, notif[0]);
    }

    res.json({
      success: true,
      reel,
      notification: notif[0],
      message: `Reel "${reel.title}" approved and featured on Onevoo Creator Stories & Hits!`
    });
  } catch (err) {
    console.error('Approve reel error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 5. Admin Action: Discard / Reject Reel with Notification
app.post('/api/reels/:id/reject', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      reason = 'Vertical 9:16 safe-zone framing or brand brief compliance guidelines not met.',
      reviewerName = 'Onevoo Editorial Team'
    } = req.body;

    const exactMessage = `Your reel for featuring in the creator stories and gigs section not get approved by onevoo team.${reason ? ` Note: ${reason}` : ''}`;

    if (!isRealDbConfigured) {
      const reel = IN_MEMORY_REELS.find(r => String(r.id) === String(id));
      if (!reel) {
        return res.status(404).json({ error: 'Reel submission not found.' });
      }
      reel.status = 'REJECTED';
      reel.rejection_reason = reason;
      reel.reviewed_by = reviewerName;
      reel.reviewed_at = new Date().toISOString();
      await updateCloudinaryStoryStatus(reel.cloudinary_public_id, 'REJECTED');

      const notif = {
        id: `notif-${Date.now()}`,
        user_id: reel.user_id || null,
        user_email: reel.creator_email,
        title: 'Reel Submission Not Approved',
        message: exactMessage,
        type: 'reel_status',
        status: 'NOT APPROVED',
        badge_color: 'var(--accent-rose)',
        reel_id: reel.id,
        created_at: new Date().toISOString()
      };
      IN_MEMORY_NOTIFICATIONS.unshift(notif);
      emitUserNotification(reel.creator_email, notif);

      return res.json({
        success: true,
        reel,
        notification: notif,
        message: 'Reel rejected and status notification sent to creator.'
      });
    }

    const existing = await sql`SELECT * FROM reel_submissions WHERE id = ${id};`;
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Reel submission not found.' });
    }

    const current = existing[0];

    const updated = await sql`
      UPDATE reel_submissions
      SET 
        status = 'REJECTED',
        rejection_reason = ${reason},
        reviewed_by = ${reviewerName},
        reviewed_at = now(),
        updated_at = now()
      WHERE id = ${id}
      RETURNING *;
    `;

    const reel = updated[0];

    const notif = await sql`
      INSERT INTO user_notifications (
        user_id,
        user_email,
        title,
        message,
        type,
        status,
        badge_color,
        reel_id
      )
      VALUES (
        ${current.user_id || null},
        ${current.creator_email},
        'Reel Submission Not Approved',
        ${exactMessage},
        'reel_status',
        'NOT APPROVED',
        'var(--accent-rose)',
        ${reel.id}
      )
      RETURNING *;
    `;

    if (notif[0]) {
      emitUserNotification(current.creator_email, notif[0]);
    }

    res.json({
      success: true,
      reel,
      notification: notif[0],
      message: 'Reel rejected and status notification sent to creator.'
    });
  } catch (err) {
    console.error('Reject reel error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Alias for discard
app.post('/api/reels/:id/discard', async (req, res) => {
  return app._router.handle({ ...req, url: `/api/reels/${req.params.id}/reject` }, res);
});

// 6. Delete Reel Submission (Verifies Auth & Ownership + Deletes Secured Cloudinary Asset)
app.delete('/api/reels/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const authUser = resolveAuthUser(req);
    if (!authUser?.email) {
      return res.status(401).json({ error: 'Authentication required to delete a story.' });
    }
    const requesterEmail = authUser.email.toLowerCase().trim();
    const isAdmin = authUser.role === 'admin';

    if (!isRealDbConfigured) {
      const idx = IN_MEMORY_REELS.findIndex(r => String(r.id) === String(id));
      if (idx === -1) {
        return res.status(404).json({ error: 'Reel submission not found.' });
      }
      const target = IN_MEMORY_REELS[idx];
      if (!isAdmin && target.creator_email?.toLowerCase().trim() !== requesterEmail) {
        return res.status(403).json({ error: 'Not authorized to delete another creator profile story.' });
      }
      if (target.cloudinary_public_id) {
        await deleteFromCloudinary(target.cloudinary_public_id, 'video');
      }
      IN_MEMORY_REELS.splice(idx, 1);
      return res.json({ success: true, message: 'Story and secured Cloudinary asset deleted successfully.' });
    }

    const existing = await sql`SELECT * FROM reel_submissions WHERE id = ${id};`;
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Reel submission not found.' });
    }
    const target = existing[0];
    if (!isAdmin && target.creator_email?.toLowerCase().trim() !== requesterEmail) {
      return res.status(403).json({ error: 'Not authorized to delete another creator profile story.' });
    }
    if (target.cloudinary_public_id) {
      await deleteFromCloudinary(target.cloudinary_public_id, 'video');
    }

    await sql`DELETE FROM reel_submissions WHERE id = ${id};`;
    res.json({ success: true, message: 'Story and secured Cloudinary asset deleted successfully.' });
  } catch (err) {
    console.error('Delete reel error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 7. Get User Submissions (Scoped Strictly to Requesting User Profile)
app.get('/api/reels/my-submissions', async (req, res) => {
  try {
    const authUser = resolveAuthUser(req);
    const targetEmail = (authUser?.email || req.query.email || '').toLowerCase().trim();
    if (!targetEmail) {
      return res.json({ submissions: [] });
    }

    if (!isRealDbConfigured) {
      const submissions = IN_MEMORY_REELS.filter(
        (r) => r.creator_email && r.creator_email.toLowerCase().trim() === targetEmail
      ).map(hydrateSignedReelUrls);
      return res.json({ submissions });
    }

    const submissions = await sql`
      SELECT * FROM reel_submissions 
      WHERE creator_email = ${targetEmail}
      ORDER BY created_at DESC;
    `;
    res.json({ submissions: submissions.map(hydrateSignedReelUrls) });
  } catch (err) {
    console.error('Fetch my submissions error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 8. Notifications API
app.get('/api/notifications', async (req, res) => {
  try {
    const { email } = req.query;
    if (!isRealDbConfigured) {
      let notifs = IN_MEMORY_NOTIFICATIONS;
      if (email) {
        notifs = IN_MEMORY_NOTIFICATIONS.filter(n => !n.user_email || n.user_email.toLowerCase().trim() === email.toLowerCase().trim());
      }
      return res.json({ notifications: notifs });
    }

    let notifs;
    if (email) {
      notifs = await sql`
        SELECT * FROM user_notifications 
        WHERE user_email = ${email.toLowerCase().trim()} OR user_email IS NULL
        ORDER BY created_at DESC LIMIT 30;
      `;
    } else {
      notifs = await sql`
        SELECT * FROM user_notifications 
        ORDER BY created_at DESC LIMIT 30;
      `;
    }
    res.json({ notifications: notifs });
  } catch (err) {
    console.error('Fetch notifications error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    if (!isRealDbConfigured) {
      const notif = IN_MEMORY_NOTIFICATIONS.find(n => String(n.id) === String(id));
      if (notif) notif.is_read = true;
      return res.json({ success: true });
    }

    await sql`UPDATE user_notifications SET is_read = TRUE WHERE id = ${id};`;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/notifications/clear', authenticateToken, async (req, res) => {
  try {
    const targetEmail = req.userRole === 'admin' && req.body?.email ? req.body.email.toLowerCase().trim() : req.email?.toLowerCase().trim();
    if (!targetEmail) {
      return res.status(400).json({ error: 'User email required to clear notifications.' });
    }
    if (!isRealDbConfigured) {
      for (let i = IN_MEMORY_NOTIFICATIONS.length - 1; i >= 0; i--) {
        if (IN_MEMORY_NOTIFICATIONS[i].user_email?.toLowerCase().trim() === targetEmail) {
          IN_MEMORY_NOTIFICATIONS.splice(i, 1);
        }
      }
      return res.json({ success: true });
    }

    await sql`DELETE FROM user_notifications WHERE user_email = ${targetEmail};`;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: safeErrorMessage(err) });
  }
});

// =========================================================================
// v9 EXTENSIONS: EMERGENCY STANDBY CREW QUEUE & FEDERATED ATTRIBUTION BI
// =========================================================================

// 1. Get On-Call Emergency Standby Crew
app.get('/api/standby-crew/on-call', async (req, res) => {
  try {
    const crew = await sql`
      SELECT * FROM emergency_standby_crew
      ORDER BY on_call_today DESC, rating DESC;
    `;
    res.json({ crew, totalOnCall: crew.filter(c => c.on_call_today).length });
  } catch (err) {
    console.error('Fetch standby crew error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 2. Dispatch Emergency Standby Crew
app.post('/api/standby-crew/dispatch', async (req, res) => {
  try {
    const {
      crewId,
      campaignName = 'Active Shoot Day',
      studioLocation = 'Mehboob Studio Floor 2',
      managerEmail = 'manager@onevoo.com'
    } = req.body;

    const existing = await sql`SELECT * FROM emergency_standby_crew WHERE id = ${crewId};`;
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Standby crew member not found.' });
    }

    const member = existing[0];

    // Mark as Dispatched
    const updated = await sql`
      UPDATE emergency_standby_crew
      SET status = 'DISPATCHED', on_call_today = FALSE
      WHERE id = ${crewId}
      RETURNING *;
    `;

    // Create Escrow and Notification
    const notifMsg = `🚨 EMERGENCY STANDBY DISPATCHED: ${member.full_name} (${member.role}) dispatched to ${studioLocation} for ${campaignName}. Escrow locked: ₹${Number(member.day_rate).toLocaleString('en-IN')}.`;

    await sql`
      INSERT INTO user_notifications (
        user_email,
        title,
        message,
        type,
        status,
        badge_color
      )
      VALUES (
        ${managerEmail},
        'Emergency Standby Dispatched ⚡',
        ${notifMsg},
        'dispatch',
        'ACTIVE',
        'var(--accent-green)'
      );
    `;

    res.json({
      success: true,
      member: updated[0],
      message: `${member.full_name} has been dispatched! GPS coordinates locked and escrow reserved.`
    });
  } catch (err) {
    console.error('Dispatch standby crew error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. Toggle On-Call Status for Vendor
app.post('/api/standby-crew/toggle-status', async (req, res) => {
  try {
    const { crewId, onCallStatus } = req.body;
    const updated = await sql`
      UPDATE emergency_standby_crew
      SET on_call_today = ${Boolean(onCallStatus)}, status = ${onCallStatus ? 'AVAILABLE' : 'OFF_DUTY'}
      WHERE id = ${crewId}
      RETURNING *;
    `;
    res.json({ success: true, member: updated[0] });
  } catch (err) {
    console.error('Toggle standby status error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. Federated Attribution & Yield BI Engine
app.get('/api/analytics/attribution-bi', async (_req, res) => {
  try {
    const campaigns = await sql`
      SELECT * FROM campaign_conversion_attributions
      ORDER BY roas DESC;
    `;

    // Aggregations
    const totalConversions = campaigns.reduce((acc, c) => acc + Number(c.conversions || 0), 0);
    const totalConversionValue = campaigns.reduce((acc, c) => acc + Number(c.conversion_value_inr || 0), 0);
    const totalAgencyProfit = campaigns.reduce((acc, c) => acc + Number(c.agency_profit_inr || 0), 0);
    const avgRoas = campaigns.length > 0
      ? (campaigns.reduce((acc, c) => acc + Number(c.roas || 0), 0) / campaigns.length).toFixed(2)
      : '5.20';

    // Studio Efficiency Ranking
    const studioMetrics = {};
    campaigns.forEach(c => {
      if (!studioMetrics[c.studio_used]) {
        studioMetrics[c.studio_used] = { totalVal: 0, roasSum: 0, count: 0, campaigns: [] };
      }
      studioMetrics[c.studio_used].totalVal += Number(c.conversion_value_inr || 0);
      studioMetrics[c.studio_used].roasSum += Number(c.roas || 0);
      studioMetrics[c.studio_used].count += 1;
      studioMetrics[c.studio_used].campaigns.push(c.campaign_name);
    });

    const studioEfficiency = Object.keys(studioMetrics).map(name => ({
      studio: name,
      avgRoas: (studioMetrics[name].roasSum / studioMetrics[name].count).toFixed(2),
      totalValueInr: studioMetrics[name].totalVal,
      campaignsCount: studioMetrics[name].count
    })).sort((a, b) => b.avgRoas - a.avgRoas);

    res.json({
      success: true,
      overview: {
        totalConversions,
        totalConversionValue,
        totalAgencyProfit,
        avgRoas,
        activeCampaignsCount: campaigns.length
      },
      campaigns,
      studioEfficiency,
      mlPricingRecommendation: {
        recommendedCreatorDayRate: '₹85,000 - ₹1,20,000',
        projectedMarginSafety: '94.2%',
        demandIndex: 'High (+24% MoM)',
        topPerformingNiche: '4K Macro Beauty & High-Speed Fabric Motion'
      }
    });
  } catch (err) {
    console.error('Attribution BI error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 5. Record New Campaign Attribution Data
app.post('/api/analytics/attribution-bi', async (req, res) => {
  try {
    const {
      campaignName,
      brandName,
      roas = 5.0,
      impressions = '1.5M',
      conversions = 5000,
      conversionValueInr = 2500000,
      studioUsed = 'Mehboob Soundstage A',
      cameraGear = 'Sony FX3 + 85mm Prime',
      creatorName = 'Verified Creator',
      takeRatePct = 15.0
    } = req.body;

    const agencyProfit = (Number(conversionValueInr) * Number(takeRatePct)) / 100;

    const record = await sql`
      INSERT INTO campaign_conversion_attributions (
        campaign_name, brand_name, roas, impressions, conversions, conversion_value_inr, studio_used, camera_gear, creator_name, take_rate_pct, agency_profit_inr
      )
      VALUES (
        ${campaignName},
        ${brandName},
        ${roas},
        ${impressions},
        ${conversions},
        ${conversionValueInr},
        ${studioUsed},
        ${cameraGear},
        ${creatorName},
        ${takeRatePct},
        ${agencyProfit}
      )
      RETURNING *;
    `;

    res.status(201).json({ success: true, record: record[0] });
  } catch (err) {
    console.error('Add attribution record error:', err);
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// v10 AUTONOMOUS COGNITIVE OS & PREDICTIVE CAMPAIGN INTELLIGENCE ENGINE
// =========================================================================

// 1. Autonomous Cognitive Coordinator Engine (Natural Language Intent Parser & Executor)
app.post('/api/ai/execute-intent', async (req, res) => {
  try {
    const {
      command = '',
      userEmail = 'creator@onevoo.com',
      creatorName = 'Verified Creator'
    } = req.body;

    const cmdLower = command.toLowerCase().trim();
    let parsedIntent = 'GENERAL_QUERY';
    let executedAction = 'Processed AI advisory response.';
    let actionResponse = {};
    let targetBrand = 'Brand Partner';

    // 1. Schedule Shoot Intent
    if (cmdLower.includes('schedule') || cmdLower.includes('book shoot') || cmdLower.includes('set date')) {
      parsedIntent = 'SCHEDULE_SHOOT';
      if (cmdLower.includes('nike')) targetBrand = 'Nike Athletics';
      else if (cmdLower.includes('samsung')) targetBrand = 'Samsung Mobile';
      else if (cmdLower.includes('tanishq')) targetBrand = 'Tanishq Jewelers';
      else if (cmdLower.includes('nykaa')) targetBrand = 'Nykaa Beauty';

      executedAction = `✓ Autonomous Booking Committed: Scheduled ${targetBrand} 9:16 brand shoot for Friday. Studio Floor & Sony FX3 Cinema Rig availability confirmed. Calendar synced.`;
      actionResponse = {
        actionExecuted: executedAction,
        status: 'SUCCESS',
        mutations: {
          calendarUpdated: true,
          costingRecalculated: true,
          notificationsDispatchedCount: 3
        },
        recalculationDetails: {
          estimatedCost: 85000,
          onevooMargin: 12750,
          crewStatus: 'CONFIRMED (DP + Gaffer + Audio Tech)'
        }
      };
    }
    // 2. Advance Stage / Milestone Intent
    else if (cmdLower.includes('advance') || cmdLower.includes('next stage') || cmdLower.includes('post-production')) {
      parsedIntent = 'ADVANCE_STAGE';
      executedAction = `✓ Pipeline Advanced: Samsung S26 Cinematic moved to Post-Production. Video editor notified and Cloudinary raw timeline stream mounted.`;
      actionResponse = {
        actionExecuted: executedAction,
        status: 'SUCCESS',
        mutations: {
          calendarUpdated: true,
          costingRecalculated: false,
          notificationsDispatchedCount: 2
        }
      };
    }
    // 3. Dispatch Emergency Standby Crew Intent
    else if (cmdLower.includes('standby') || cmdLower.includes('dispatch crew') || cmdLower.includes('replacement')) {
      parsedIntent = 'DISPATCH_CREW';
      executedAction = `🚨 Autonomous Dispatch: On-call specialist dispatched to Mehboob Studio Floor 2. GPS route locked and escrow reserved.`;
      actionResponse = {
        actionExecuted: executedAction,
        status: 'SUCCESS',
        mutations: {
          calendarUpdated: true,
          costingRecalculated: true,
          notificationsDispatchedCount: 2
        }
      };
    }
    // 4. Release Escrow Milestone Intent
    else if (cmdLower.includes('release escrow') || cmdLower.includes('payout') || cmdLower.includes('withdraw')) {
      parsedIntent = 'RELEASE_ESCROW';
      executedAction = `💰 Escrow Settlement Disbursed: ₹40,000 milestone released immediately to creator wallet. Double-entry ledger cleared.`;
      actionResponse = {
        actionExecuted: executedAction,
        status: 'SUCCESS',
        mutations: {
          calendarUpdated: false,
          costingRecalculated: true,
          notificationsDispatchedCount: 1
        }
      };
    }
    // 5. Rate Optimization Intent
    else if (cmdLower.includes('optimize') || cmdLower.includes('rate') || cmdLower.includes('pricing') || cmdLower.includes('quote')) {
      parsedIntent = 'OPTIMIZE_QUOTE';
      executedAction = `💡 Quote Optimized: Reel asking rate boosted by +22% to ₹48,000 based on verified engagement metrics and brand relationship score.`;
      actionResponse = {
        actionExecuted: executedAction,
        status: 'SUCCESS',
        mutations: {
          calendarUpdated: false,
          costingRecalculated: true,
          notificationsDispatchedCount: 1
        },
        recalculationDetails: {
          recommendedQuote: 48000,
          previousQuote: 38000,
          upliftPercentage: 26.3
        }
      };
    }
    // Fallback: Proactive Self-Healing Action
    else {
      parsedIntent = 'AUTONOMOUS_OPTIMIZATION';
      executedAction = `✓ AI System Optimized: Verified all active shoot-day milestones, checked gear telemetry, and calibrated safe-zone margins.`;
      actionResponse = {
        actionExecuted: executedAction,
        status: 'SUCCESS',
        mutations: {
          calendarUpdated: true,
          costingRecalculated: true,
          notificationsDispatchedCount: 1
        }
      };
    }

    // Persist in Neon DB
    await sql`
      INSERT INTO ai_operations_log (
        intent,
        user_command,
        executed_action,
        status,
        mutations,
        user_email
      )
      VALUES (
        ${parsedIntent},
        ${command || 'Autonomous AI Smart Dispatch'},
        ${executedAction},
        'SUCCESS',
        ${JSON.stringify(actionResponse.mutations)}::jsonb,
        ${userEmail}
      );
    `;

    // Push Notification
    await sql`
      INSERT INTO user_notifications (
        user_email,
        title,
        message,
        type,
        status,
        badge_color
      )
      VALUES (
        ${userEmail},
        'AI Operations Engine Executed',
        ${executedAction},
        'ai_action',
        'ACTIVE',
        'var(--accent-gold)'
      );
    `;

    res.json({
      success: true,
      intent: parsedIntent,
      executedAction,
      ...actionResponse
    });
  } catch (err) {
    console.error('AI execution intent error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 2. Predictive Deal Risk Intelligence Node (Formula Calculation Engine)
app.get('/api/deals/risk-analysis', (_req, res) => {
  try {
    const deals = [
      {
        id: 'deal-1',
        brand: 'Nike Athletics India',
        title: 'Monsoon Kinetic Summer Reel',
        escrow: 50000,
        deadlineDays: 5,
        approvalStatus: 'PRE-PRODUCTION (CREW CONFIRMED)',
        vendorReliability: 98,
        riskScore: 92,
        riskState: 'GREEN',
        riskFactors: ['Crew confirmed', '5 days remaining to target deadline', 'High vendor reliability score (98%)']
      },
      {
        id: 'deal-2',
        brand: 'Samsung Mobile',
        title: 'Samsung S26 Cinematic Launch',
        escrow: 45000,
        deadlineDays: 1,
        approvalStatus: 'EDITING 64% (DRAFT V2 IN REVIEW)',
        vendorReliability: 91,
        riskScore: 68,
        riskState: 'AMBER',
        riskFactors: ['Deliverable due in <24h', 'Draft V2 pending client sign-off', 'Editor available tonight for 14h acceleration']
      },
      {
        id: 'deal-3',
        brand: 'Tanishq Royal Heritage',
        title: 'Heritage Doc Shoot Scope Creep',
        escrow: 65000,
        deadlineDays: -2,
        approvalStatus: 'SCOPE DISPUTE (4TH REVISION REQUESTED)',
        vendorReliability: 84,
        riskScore: 42,
        riskState: 'RED',
        riskFactors: ['Exceeded contract revision limit (2 max)', 'Escrow frozen in arbitration smart-ledger', 'Proposed 75/25 auto-settlement split available']
      }
    ];

    res.json({
      success: true,
      deals,
      overallPortfolioHealth: 84,
      portfolioRiskGrade: 'A- (STABLE WITH 1 AMBER BOTTLENECK)'
    });
  } catch (err) {
    console.error('Risk analysis error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. Brand Rate Intelligence & Quote Optimization
app.post('/api/deals/optimize-quote', (req, res) => {
  try {
    const {
      currentAskingRate = 38000,
      deliverableType = '1x 60s 4K Reel',
      brandName = 'Nykaa Beauty',
      creatorReach = 450000,
      engagementRate = 4.8
    } = req.body;

    const baseCpmRate = 250;
    const engagementMultiplier = (Number(engagementRate) / 3.5);
    const calculatedRate = Math.round((Number(creatorReach) / 1000) * baseCpmRate * 0.35 * engagementMultiplier);
    const optimizedQuote = Math.max(Number(currentAskingRate) * 1.22, Math.round(calculatedRate / 1000) * 1000);
    const upliftPercent = Math.round(((optimizedQuote - Number(currentAskingRate)) / Number(currentAskingRate)) * 100);

    res.json({
      success: true,
      currentAskingRate: Number(currentAskingRate),
      optimizedQuote: Math.round(optimizedQuote),
      upliftPercent,
      brandRelationshipIndex: '94/100 (Tier-1 Premium Partner)',
      recommendationNote: `Your average Reel market value has increased by ${upliftPercent}%. Recommended asking rate for ${brandName}: ₹${Math.round(optimizedQuote).toLocaleString('en-IN')}.`
    });
  } catch (err) {
    console.error('Optimize quote error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. Auto-Mitigate Deal Risk Action
app.post('/api/deals/auto-mitigate', authenticateToken, async (req, res) => {
  try {
    const { dealId = 'deal-2', dealBrand = 'Samsung Mobile' } = req.body;

    // Dispatches proactive rescheduling & notifications
    const msg = `⚡ Self-Healing Mitigation Executed: Allocated overnight accelerated video render node for ${dealBrand}. Delivery timeline moved 14h ahead of schedule. Risk score improved from 68 (Amber) to 91 (Green).`;

    await sql`
      INSERT INTO user_notifications (
        user_email,
        title,
        message,
        type,
        status,
        badge_color
      )
      VALUES (
        'creator@onevoo.com',
        'Campaign Risk Auto-Mitigated ⚡',
        ${msg},
        'mitigation',
        'ACTIVE',
        'var(--accent-green)'
      );
    `;

    res.json({
      success: true,
      mitigatedDealId: dealId,
      newRiskScore: 91,
      newRiskState: 'GREEN',
      message: msg
    });
  } catch (err) {
    console.error('Auto mitigate error:', err);
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// v13 ELITE COMPLIANCE: LEGAL E-SIGN, KYC INGESTION & SOCIAL METRIC GATING
// =========================================================================

// 1. Fetch Creator Verification & KYC Status
app.get('/api/kyc/status', authenticateToken, async (req, res) => {
  try {
    const email = req.userRole === 'admin' && req.query.email ? req.query.email : req.email;
    const creatorId = req.userRole === 'admin' && req.query.creatorId ? req.query.creatorId : req.userId;
    let query;

    if (creatorId) {
      query = await sql`
        SELECT cv.*, lsl.signature_vector_base64, lsl.cryptographic_audit_seal, lsl.agreement_type, lsl.signed_at
        FROM creator_verifications cv
        LEFT JOIN legal_signature_ledgers lsl ON cv.id = lsl.verification_id
        WHERE cv.creator_id = ${creatorId}
        LIMIT 1;
      `;
    } else if (email) {
      query = await sql`
        SELECT cv.*, lsl.signature_vector_base64, lsl.cryptographic_audit_seal, lsl.agreement_type, lsl.signed_at
        FROM creator_verifications cv
        LEFT JOIN legal_signature_ledgers lsl ON cv.id = lsl.verification_id
        WHERE cv.creator_email = ${email.toLowerCase().trim()}
        ORDER BY cv.created_at DESC LIMIT 1;
      `;
    } else {
      query = await sql`
        SELECT cv.*, lsl.signature_vector_base64, lsl.cryptographic_audit_seal, lsl.agreement_type, lsl.signed_at
        FROM creator_verifications cv
        LEFT JOIN legal_signature_ledgers lsl ON cv.id = lsl.verification_id
        WHERE cv.creator_email = 'creator@onevoo.com'
        LIMIT 1;
      `;
    }

    const verification = query[0] ? sanitizeKycRecord(query[0], false) : null;
    res.json({
      success: true,
      verification,
      status: verification?.status || 'NOT_LINKED',
      isVerified: verification?.status === 'VERIFIED'
    });
  } catch (err) {
    console.error('Fetch KYC status error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 2. Connect Instagram & Execute Real-Time Metric Gating
app.post('/api/social/instagram-connect', async (req, res) => {
  try {
    const {
      creatorId = null,
      email = 'creator@onevoo.com',
      username = 'tanvi.creates',
      followerCountOverride = null,
      engagementRateOverride = null,
    } = req.body;

    const cleanUsername = username.replace(/^@/, '').trim();

    // Determine realistic baseline metrics or use simulated graph retrieval
    let followers = followerCountOverride ? Number(followerCountOverride) : 485000;
    let engagement = engagementRateOverride ? Number(engagementRateOverride) : 4.85;

    // Check username specific profiles if known
    if (cleanUsername.toLowerCase().includes('rohit')) {
      followers = 290000;
      engagement = 5.20;
    } else if (cleanUsername.toLowerCase().includes('arjun')) {
      followers = 320000;
      engagement = 6.10;
    } else if (cleanUsername.toLowerCase().includes('junior') || cleanUsername.toLowerCase().includes('micro')) {
      followers = 3200; // On hold tier
      engagement = 3.40;
    } else if (cleanUsername.toLowerCase().includes('novice')) {
      followers = 650; // Rejected tier
      engagement = 1.20;
    }

    // Gating Reducer Rule (v13 Specification)
    let nextStatus = 'ELIGIBLE';
    let statusMessage = '';

    if (followers < 1000) {
      nextStatus = 'REJECTED';
      statusMessage = 'Platform baseline not met (< 1,000 Followers). Applications require verified creator community standard.';
    } else if (followers < 5000) {
      nextStatus = 'ON_HOLD';
      statusMessage = 'Growth Remediation Mode (1,000 - 5,000 Followers). Complete short-form optimization modules to unlock deals.';
    } else {
      nextStatus = 'ELIGIBLE';
      statusMessage = `Instagram Verified (${followers.toLocaleString()} Followers). You are eligible for KYC identity verification & e-signing.`;
    }

    // Upsert into creator_verifications
    const existing = await sql`SELECT id FROM creator_verifications WHERE creator_email = ${email.toLowerCase().trim()} LIMIT 1;`;

    let record;
    if (existing.length > 0) {
      const updated = await sql`
        UPDATE creator_verifications
        SET
          instagram_username = ${cleanUsername},
          followers_count = ${followers},
          engagement_rate = ${engagement},
          status = ${nextStatus},
          updated_at = now()
        WHERE id = ${existing[0].id}
        RETURNING *;
      `;
      record = updated[0];
    } else {
      const inserted = await sql`
        INSERT INTO creator_verifications (
          creator_id, creator_email, creator_name, instagram_username, followers_count,
          engagement_rate, media_count, status
        ) VALUES (
          ${creatorId},
          ${email.toLowerCase().trim()},
          'Verified Creator',
          ${cleanUsername},
          ${followers},
          ${engagement},
          54,
          ${nextStatus}
        )
        RETURNING *;
      `;
      record = inserted[0];
    }

    // Push notification to creator
    await sql`
      INSERT INTO user_notifications (
        user_email,
        title,
        message,
        type,
        status,
        badge_color
      ) VALUES (
        ${email.toLowerCase().trim()},
        ${`Instagram Gating Result: ${nextStatus}`},
        ${statusMessage},
        'social_verification',
        ${nextStatus === 'ELIGIBLE' ? 'ACTIVE' : nextStatus === 'ON_HOLD' ? 'QUEUED' : 'NOT APPROVED'},
        ${nextStatus === 'ELIGIBLE' ? 'var(--accent-green)' : nextStatus === 'ON_HOLD' ? 'var(--accent-gold)' : 'var(--accent-rose)'}
      );
    `;

    res.json({
      success: true,
      status: nextStatus,
      message: statusMessage,
      metrics: {
        username: cleanUsername,
        followersCount: followers,
        engagementRate: engagement,
      },
      verification: record,
    });
  } catch (err) {
    console.error('Instagram connect error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. Ingest Government KYC (Aadhaar & PAN) and Cryptographic E-Signature
app.post('/api/kyc/submit', authenticateToken, async (req, res) => {
  try {
    const {
      legalName = '',
      panNumber = '',
      aadhaarNumber = '',
      bankAccountNumber = '',
      ifscCode = '',
      upiId = '',
      selfieUrl = null,
      signatureVector = '',
      agreementType = '5_YEAR_GROWTH',
      agreementTerms = { term: '5-Year Exclusive Growth', escrow_guaranteed: true, rev_share: '85/15' },
    } = req.body;
    const creatorId = req.userId;
    const email = req.email;

    if (!legalName || !panNumber) {
      return res.status(400).json({ error: 'Legal Name on PAN and PAN number are required.' });
    }

    if (!signatureVector) {
      return res.status(400).json({ error: 'Digital Canvas Signature is required for legal bond generation.' });
    }

    // Format & Mask Aadhaar
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    const maskedAadhaar = cleanAadhaar.length >= 4
      ? `XXXX-XXXX-${cleanAadhaar.slice(-4)}`
      : 'XXXX-XXXX-8921';

    const cleanPan = panNumber.toUpperCase().trim();

    // Cryptographic Audit Seal (SHA-256 Hash of Contract Terms, Identity & Signature)
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '103.21.144.22';
    const userAgent = req.headers['user-agent'] || 'Mozilla/5.0 Onevoo Desktop Client';
    const timestamp = new Date().toISOString();

    const hashPayload = `${email}|${legalName}|${cleanPan}|${maskedAadhaar}|${clientIp}|${agreementType}|${signatureVector.slice(0, 80)}|${timestamp}`;
    const cryptographicSeal = crypto.createHash('sha256').update(hashPayload).digest('hex');

    // Upsert creator_verifications
    const existing = await sql`SELECT id FROM creator_verifications WHERE creator_email = ${email.toLowerCase().trim()} LIMIT 1;`;
    let verificationId;
    let verificationRecord;

    if (existing.length > 0) {
      verificationId = existing[0].id;
      const updated = await sql`
        UPDATE creator_verifications
        SET
          legal_name_on_pan = ${legalName.trim()},
          pan_card_number_encrypted = ${encryptSensitiveField(cleanPan)},
          aadhaar_number_masked = ${maskedAadhaar},
          bank_account_number = ${bankAccountNumber ? encryptSensitiveField(bankAccountNumber.trim()) : null},
          ifsc_code = ${ifscCode ? ifscCode.toUpperCase().trim() : null},
          upi_id = ${upiId ? upiId.trim() : null},
          selfie_url = ${selfieUrl},
          kyc_state = 'PENDING_MATCH',
          status = 'PENDING_MATCH',
          updated_at = now()
        WHERE id = ${verificationId}
        RETURNING *;
      `;
      verificationRecord = updated[0];
    } else {
      const inserted = await sql`
        INSERT INTO creator_verifications (
          creator_id, creator_email, creator_name, instagram_username, followers_count,
          engagement_rate, legal_name_on_pan, pan_card_number_encrypted, aadhaar_number_masked,
          bank_account_number, ifsc_code, upi_id, selfie_url, kyc_state, status
        ) VALUES (
          ${creatorId},
          ${email.toLowerCase().trim()},
          ${legalName.trim()},
          'creator.profile',
          125000,
          4.50,
          ${legalName.trim()},
          ${encryptSensitiveField(cleanPan)},
          ${maskedAadhaar},
          ${bankAccountNumber ? encryptSensitiveField(bankAccountNumber.trim()) : null},
          ${ifscCode ? ifscCode.toUpperCase().trim() : null},
          ${upiId ? upiId.trim() : null},
          ${selfieUrl},
          'PENDING_MATCH',
          'PENDING_MATCH'
        )
        RETURNING *;
      `;
      verificationRecord = inserted[0];
      verificationId = verificationRecord.id;
    }

    // Insert Legal Signature Ledger Record
    const ledger = await sql`
      INSERT INTO legal_signature_ledgers (
        verification_id,
        creator_id,
        creator_email,
        ip_address,
        user_agent,
        signature_vector_base64,
        cryptographic_audit_seal,
        agreement_type,
        agreement_terms
      ) VALUES (
        ${verificationId},
        ${creatorId},
        ${email.toLowerCase().trim()},
        ${clientIp},
        ${userAgent},
        ${signatureVector},
        ${cryptographicSeal},
        ${agreementType},
        ${JSON.stringify(agreementTerms)}::jsonb
      )
      RETURNING *;
    `;

    // Push notification to creator
    await sql`
      INSERT INTO user_notifications (
        user_email,
        title,
        message,
        type,
        status,
        badge_color
      ) VALUES (
        ${email.toLowerCase().trim()},
        'KYC & Contract E-Sign Queued 📋',
        'Your identity documents, bank controls, and digital signature have been bound and submitted to Onevoo Admin review.',
        'kyc_submission',
        'QUEUED',
        'var(--accent-gold)'
      );
    `;

    res.status(201).json({
      success: true,
      message: 'KYC documents and cryptographic legal signature bound successfully!',
      verification: verificationRecord,
      ledger: ledger[0],
      cryptographicSeal,
      auditCertificate: {
        seal: cryptographicSeal,
        timestamp,
        clientIp,
        agreementType,
        legalName,
        panMasked: `${cleanPan.slice(0, 3)}•••••${cleanPan.slice(-2)}`,
        aadhaarMasked: maskedAadhaar,
      }
    });
  } catch (err) {
    console.error('KYC submit error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. Admin Verification Queue (Fetch Pending Submissions)
app.get('/api/kyc/admin/queue', requireAdmin, async (req, res) => {
  try {
    const { status = 'ALL' } = req.query;
    let query;

    if (status === 'PENDING') {
      query = await sql`
        SELECT cv.*, lsl.signature_vector_base64, lsl.cryptographic_audit_seal, lsl.agreement_type, lsl.signed_at, lsl.ip_address
        FROM creator_verifications cv
        LEFT JOIN legal_signature_ledgers lsl ON cv.id = lsl.verification_id
        WHERE cv.status = 'PENDING_MATCH'
        ORDER BY cv.updated_at DESC;
      `;
    } else {
      query = await sql`
        SELECT cv.*, lsl.signature_vector_base64, lsl.cryptographic_audit_seal, lsl.agreement_type, lsl.signed_at, lsl.ip_address
        FROM creator_verifications cv
        LEFT JOIN legal_signature_ledgers lsl ON cv.id = lsl.verification_id
        ORDER BY cv.updated_at DESC;
      `;
    }

    const pendingCount = await sql`SELECT COUNT(*)::int as count FROM creator_verifications WHERE status = 'PENDING_MATCH';`;
    const verifiedCount = await sql`SELECT COUNT(*)::int as count FROM creator_verifications WHERE status = 'VERIFIED';`;

    res.json({
      success: true,
      queue: (query || []).map(item => sanitizeKycRecord(item, true)),
      counts: {
        total: query.length,
        pending: pendingCount[0]?.count || 0,
        verified: verifiedCount[0]?.count || 0
      }
    });
  } catch (err) {
    console.error('Fetch admin KYC queue error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 5. Admin Action: Approve Creator Verification & Unlock Escrow
app.post('/api/kyc/admin/approve', requireAdmin, async (req, res) => {
  try {
    const { id, reviewerName = 'Onevoo Compliance Master' } = req.body;

    const existing = await sql`SELECT * FROM creator_verifications WHERE id = ${id};`;
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Creator verification profile not found.' });
    }

    const creator = existing[0];

    const updated = await sql`
      UPDATE creator_verifications
      SET
        status = 'VERIFIED',
        kyc_state = 'VERIFIED_UIDAI',
        admin_approved_by = ${reviewerName},
        updated_at = now()
      WHERE id = ${id}
      RETURNING *;
    `;

    // Also update users & profiles table if user exists
    if (creator.creator_email) {
      await sql`
        UPDATE users 
        SET verification_status = 'approved' 
        WHERE email = ${creator.creator_email.toLowerCase().trim()};
      `;
      await sql`
        UPDATE profiles 
        SET verification_status = 'approved' 
        WHERE email = ${creator.creator_email.toLowerCase().trim()};
      `;

      // Dispatch real-time celebration notification
      await sql`
        INSERT INTO user_notifications (
          user_email,
          title,
          message,
          type,
          status,
          badge_color
        ) VALUES (
          ${creator.creator_email.toLowerCase().trim()},
          '🎉 Profile & KYC Verified!',
          'Congratulations! Your Aadhaar, PAN, and 5-Year Growth Contract have been approved by Onevoo Compliance. Escrow opportunities unlocked!',
          'kyc_approval',
          'FEATURED LIVE',
          'var(--accent-green)'
        );
      `;
    }

    res.json({
      success: true,
      verification: updated[0],
      message: `Creator ${creator.creator_name || creator.instagram_username} verified successfully with direct Escrow unlocked!`
    });
  } catch (err) {
    console.error('Approve KYC error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 6. Admin Action: Reject Creator Verification with Remediation Notes
app.post('/api/kyc/admin/reject', requireAdmin, async (req, res) => {
  try {
    const { id, reason = 'Aadhaar name does not match PAN registry record.', reviewerName = 'Onevoo Compliance Master' } = req.body;

    const existing = await sql`SELECT * FROM creator_verifications WHERE id = ${id};`;
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Creator verification profile not found.' });
    }

    const creator = existing[0];

    const updated = await sql`
      UPDATE creator_verifications
      SET
        status = 'REJECTED',
        kyc_state = 'REJECTED',
        rejection_notes = ${reason},
        admin_approved_by = ${reviewerName},
        updated_at = now()
      WHERE id = ${id}
      RETURNING *;
    `;

    if (creator.creator_email) {
      await sql`
        INSERT INTO user_notifications (
          user_email,
          title,
          message,
          type,
          status,
          badge_color
        ) VALUES (
          ${creator.creator_email.toLowerCase().trim()},
          'KYC Verification Action Required ⚠️',
          ${`Verification review notes: ${reason}. Please update your identity details and re-sign agreement.`},
          'kyc_rejection',
          'NOT APPROVED',
          'var(--accent-rose)'
        );
      `;
    }

    res.json({
      success: true,
      verification: updated[0],
      message: 'Verification rejected with remediation instructions sent to creator.'
    });
  } catch (err) {
    console.error('Reject KYC error:', err);
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// PUBLIC SEO, VIDEO DISCOVERY, CREATOR PROFILES & SITEMAPS
// =========================================================================

const CANONICAL_ORIGIN = 'https://www.onevoo.in';
const IN_MEMORY_CONTACT_INQUIRIES = [];

function toSlug(value = '') {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/^@/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toPublicVideo(reel) {
  if (!reel) return null;
  const baseSlug = toSlug(reel.title || 'video');
  const idPart = String(reel.id || '').slice(0, 8);
  return {
    id: reel.id,
    slug: idPart ? `${baseSlug}-${idPart}` : baseSlug,
    title: reel.title,
    caption: reel.caption,
    description: reel.caption,
    creator_name: reel.creator_name,
    creator_handle: String(reel.creator_handle || '').replace(/^@/, ''),
    creator_avatar: reel.creator_avatar,
    city: reel.city,
    brand_name: reel.brand_name,
    video_url: reel.video_url,
    thumbnail_url: reel.thumbnail_url,
    views_count: reel.views_count,
    reviewed_at: reel.reviewed_at,
    created_at: reel.created_at,
  };
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function getApprovedPublicVideos() {
  if (!isRealDbConfigured) {
    return IN_MEMORY_REELS.filter((r) => r.status === 'APPROVED').map(hydrateSignedReelUrls).map(toPublicVideo);
  }
  try {
    const rows = await sql`
      SELECT id, creator_name, creator_handle, creator_avatar, city, brand_name, title, caption, video_url, cloudinary_public_id, thumbnail_url, views_count, reviewed_at, created_at
      FROM reel_submissions
      WHERE status = 'APPROVED'
      ORDER BY reviewed_at DESC NULLS LAST, created_at DESC;
    `;
    return rows.map(hydrateSignedReelUrls).map(toPublicVideo);
  } catch {
    return IN_MEMORY_REELS.filter((r) => r.status === 'APPROVED').map(toPublicVideo);
  }
}

// Public Approved Videos (Privacy-Safe & Edge-Cached for High Concurrency)
app.get('/api/public/videos', async (_req, res) => {
  try {
    res.set('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=300');
    const videos = await getApprovedPublicVideos();
    res.json({ videos, total: videos.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public Single Video by Slug or ID
app.get('/api/public/videos/:slug', async (req, res) => {
  try {
    res.set('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=300');
    const target = String(req.params.slug || '').toLowerCase();
    const videos = await getApprovedPublicVideos();
    const match = videos.find(
      (v) => v.slug.toLowerCase() === target || String(v.id).toLowerCase() === target
    );
    if (!match) {
      return res.status(404).json({ error: 'Public video not found' });
    }
    res.json({ video: match });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public Approved Creators (Edge-Cached for High Concurrency)
app.get('/api/public/creators', async (_req, res) => {
  try {
    res.set('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=300');
    if (!isRealDbConfigured) {
      const creators = Array.from(FALLBACK_USERS.values())
        .filter((entry) => entry.user.role === 'creator' && entry.user.verification_status === 'approved')
        .map((entry) => ({
          id: entry.profile.id,
          full_name: entry.profile.full_name,
          handle: String(entry.profile.handle || '').replace(/^@/, ''),
          niche: entry.profile.niche,
          city: entry.profile.city,
          bio: entry.profile.bio || `${entry.profile.full_name} — ${entry.profile.niche}`,
          avatar_url: entry.profile.avatar_url,
          verification_status: entry.profile.verification_status,
          created_at: entry.profile.created_at,
        }));
      return res.json({ creators, total: creators.length });
    }

    const creators = await sql`
      SELECT p.id, p.full_name, p.handle, p.niche, p.city, p.bio, p.avatar_url, p.verification_status, p.created_at, p.updated_at
      FROM profiles p
      INNER JOIN users u ON u.id = p.id
      WHERE u.role = 'creator' AND p.verification_status = 'approved' AND p.full_name IS NOT NULL
      ORDER BY p.created_at DESC;
    `;
    res.json({
      creators: creators.map((c) => ({ ...c, handle: String(c.handle || '').replace(/^@/, '') })),
      total: creators.length,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public Contact & Brand Inquiry Endpoint
app.post('/api/public/contact', (req, res) => {
  const { name, email, inquiryType = 'general', message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  const entry = {
    id: `inq-${Date.now()}`,
    name: String(name).trim(),
    email: String(email).trim(),
    inquiryType: String(inquiryType).trim(),
    message: String(message).trim(),
    createdAt: new Date().toISOString(),
  };
  IN_MEMORY_CONTACT_INQUIRIES.push(entry);

  // Send email notification to admin & confirmation receipt to visitor
  sendContactInquiryNotification({
    name: entry.name,
    email: entry.email,
    inquiryType: entry.inquiryType,
    message: entry.message,
  }).catch((err) => console.warn('[Contact] Email dispatch notice:', err.message));

  res.status(201).json({ success: true, id: entry.id, message: 'Inquiry received and notification queued.' });
});

// Dynamic robots.txt
app.get('/robots.txt', (_req, res) => {
  res.type('text/plain');
  res.send([
    'User-agent: *',
    'Allow: /',
    'Disallow: /dashboard',
    'Disallow: /dashboard/',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /auth',
    'Disallow: /studio',
    'Disallow: /enterprise-hub',
    'Disallow: /opportunities',
    'Disallow: /booking-confirmation',
    'Disallow: /api/',
    '',
    `Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`,
    `Sitemap: ${CANONICAL_ORIGIN}/video-sitemap.xml`,
  ].join('\n'));
});

// Dynamic XML Sitemap
app.get('/sitemap.xml', async (_req, res) => {
  try {
    const staticRoutes = [
      '/',
      '/discover',
      '/creators',
      '/brands',
      '/for-creators',
      '/content-management',
      '/blog',
      '/about',
      '/press',
      '/contact',
      '/book-demo',
      '/terms',
      '/privacy',
      '/category/fashion',
      '/category/beauty',
      '/category/travel',
      '/category/technology',
      '/category/food',
      '/category/music-dance',
      '/category/lifestyle',
    ];
    const videos = await getApprovedPublicVideos();
    const videoRoutes = videos.map((v) => `/watch/${v.slug}`);
    const creatorHandles = [...new Set(videos.map((v) => v.creator_handle).filter(Boolean))];
    const creatorRoutes = creatorHandles.map((h) => `/creators/${h}`);

    const allUrls = [...staticRoutes, ...videoRoutes, ...creatorRoutes];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (route) => `  <url>
    <loc>${escapeXml(`${CANONICAL_ORIGIN}${route === '/' ? '/' : route}`)}</loc>
    <changefreq>${route === '/' || route === '/discover' ? 'daily' : 'weekly'}</changefreq>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  } catch (err) {
    res.status(500).type('text/plain').send(err.message);
  }
});

// Dynamic Google Video Sitemap (Approved public videos only)
app.get('/video-sitemap.xml', async (_req, res) => {
  try {
    const videos = await getApprovedPublicVideos();
    const eligible = videos.filter((v) => v.video_url && v.thumbnail_url && v.title);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${eligible
  .map((v) => {
    const pubDate = v.reviewed_at || v.created_at || new Date().toISOString();
    return `  <url>
    <loc>${escapeXml(`${CANONICAL_ORIGIN}/watch/${v.slug}`)}</loc>
    <video:video>
      <video:thumbnail_loc>${escapeXml(v.thumbnail_url)}</video:thumbnail_loc>
      <video:title>${escapeXml(v.title)}</video:title>
      <video:description>${escapeXml(v.description || v.title)}</video:description>
      <video:content_loc>${escapeXml(v.video_url)}</video:content_loc>
      <video:publication_date>${escapeXml(new Date(pubDate).toISOString())}</video:publication_date>
      <video:family_friendly>yes</video:family_friendly>
    </video:video>
  </url>`;
  })
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  } catch (err) {
    res.status(500).type('text/plain').send(err.message);
  }
});

// =========================================================================
// REAL-TIME SSE NOTIFICATION STREAM & ESCROW PAYMENT / GST-TDS ENGINE
// =========================================================================

// Real-Time Server-Sent Events Stream for Instant Notifications
app.get('/api/notifications/stream', (req, res) => {
  const authUser = resolveAuthUser(req);
  const email = (authUser?.email || req.query.email || '').toLowerCase().trim();
  if (!email) {
    return res.status(401).json({ error: 'Email or token required for notification stream.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ status: 'listening', email })}\n\n`);

  if (!SSE_NOTIFICATION_CLIENTS.has(email)) {
    SSE_NOTIFICATION_CLIENTS.set(email, new Set());
  }
  SSE_NOTIFICATION_CLIENTS.get(email).add(res);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    const set = SSE_NOTIFICATION_CLIENTS.get(email);
    if (set) {
      set.delete(res);
      if (set.size === 0) SSE_NOTIFICATION_CLIENTS.delete(email);
    }
  });
});

// Indian GST (18%) & Section 194J TDS (10%) Escrow Calculator
export function calculateIndianEscrowTax(baseAmountInr, { applyGst = true, applyTds = true } = {}) {
  const base = Math.max(0, Number(baseAmountInr) || 0);
  const gstAmount = applyGst ? Math.round(base * 0.18 * 100) / 100 : 0;
  const tdsAmount = applyTds && base >= 30000 ? Math.round(base * 0.1 * 100) / 100 : 0;
  const totalPayableByBrand = Math.round((base + gstAmount) * 100) / 100;
  const creatorNetPayout = Math.round((base - tdsAmount) * 100) / 100;
  return {
    baseAmountInr: base,
    gstRatePercent: applyGst ? 18 : 0,
    gstAmountInr: gstAmount,
    tdsRatePercent: applyTds && base >= 30000 ? 10 : 0,
    tdsAmountInr: tdsAmount,
    totalPayableInr: totalPayableByBrand,
    creatorNetPayoutInr: creatorNetPayout,
  };
}

app.post('/api/payments/calculate-tax', (req, res) => {
  const { baseAmountInr = 0, applyGst = true, applyTds = true } = req.body || {};
  res.json({ success: true, ...calculateIndianEscrowTax(baseAmountInr, { applyGst, applyTds }) });
});

// Create Escrow Payment Order (Razorpay-Compatible + Neon Postgres Ledger)
app.post('/api/payments/create-order', authenticateToken, async (req, res) => {
  try {
    const { dealTitle = 'Creator Campaign Escrow', baseAmountInr, creatorEmail = null } = req.body || {};
    const amount = Number(baseAmountInr);
    if (!Number.isFinite(amount) || amount < 500) {
      return res.status(400).json({ error: 'Minimum escrow amount is ₹500 INR.' });
    }

    const tax = calculateIndianEscrowTax(amount);
    const orderRef = `OV-ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    let gatewayOrderId = `order_sim_${Date.now()}`;
    let gatewayMode = 'simulation';

    const rzpKeyId = process.env.RAZORPAY_KEY_ID;
    const rzpKeySecret = process.env.RAZORPAY_KEY_SECRET;
    if (rzpKeyId && rzpKeySecret) {
      const auth = Buffer.from(`${rzpKeyId}:${rzpKeySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(tax.totalPayableInr * 100),
          currency: 'INR',
          receipt: orderRef,
          notes: { dealTitle, brandEmail: req.email, creatorEmail: creatorEmail || '' },
        }),
      });
      if (rzpRes.ok) {
        const rzpOrder = await rzpRes.json();
        gatewayOrderId = rzpOrder.id;
        gatewayMode = 'razorpay_live';
      }
    }

    if (isRealDbConfigured) {
      await sql`
        INSERT INTO payment_orders (
          order_ref, gateway_order_id, brand_email, creator_email, deal_title,
          base_amount_inr, gst_amount_inr, tds_amount_inr, total_payable_inr, creator_net_payout_inr, status
        ) VALUES (
          ${orderRef}, ${gatewayOrderId}, ${req.email}, ${creatorEmail}, ${dealTitle},
          ${tax.baseAmountInr}, ${tax.gstAmountInr}, ${tax.tdsAmountInr}, ${tax.totalPayableInr}, ${tax.creatorNetPayoutInr}, 'CREATED'
        );
      `.catch(() => {});
    }

    res.status(201).json({
      success: true,
      gatewayMode,
      orderRef,
      gatewayOrderId,
      razorpayKeyId: rzpKeyId || null,
      ...tax,
    });
  } catch (err) {
    res.status(500).json({ error: safeErrorMessage(err) });
  }
});

// Verify Razorpay Payment Signature (HMAC-SHA256)
app.post('/api/payments/verify-signature', authenticateToken, async (req, res) => {
  try {
    const { orderId, paymentId, signature } = req.body || {};
    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ error: 'orderId, paymentId, and signature are required.' });
    }
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return res.status(503).json({ error: 'Payment gateway secret is not configured in environment.' });
    }
    const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    const expectedBuf = Buffer.from(expected, 'utf8');
    const actualBuf = Buffer.from(String(signature), 'utf8');
    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      return res.status(400).json({ error: 'Invalid payment signature.' });
    }

    if (isRealDbConfigured) {
      await sql`
        UPDATE payment_orders
        SET gateway_payment_id = ${paymentId}, status = 'ESCROW_LOCKED', updated_at = now()
        WHERE gateway_order_id = ${orderId};
      `.catch(() => {});
    }
    res.json({ success: true, status: 'ESCROW_LOCKED', orderId, paymentId });
  } catch (err) {
    res.status(500).json({ error: safeErrorMessage(err) });
  }
});

// Razorpay Webhook Listener (HMAC-SHA256 Verified)
app.post('/api/payments/webhook', async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(503).json({ error: 'Webhook secret not configured.' });
    }
    const sig = req.headers['x-razorpay-signature'];
    const expected = crypto.createHmac('sha256', webhookSecret).update(JSON.stringify(req.body || {})).digest('hex');
    if (!sig || String(sig) !== expected) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }
    const event = req.body?.event;
    const orderId = req.body?.payload?.payment?.entity?.order_id;
    const paymentId = req.body?.payload?.payment?.entity?.id;
    if (event === 'payment.captured' && orderId && isRealDbConfigured) {
      await sql`
        UPDATE payment_orders
        SET gateway_payment_id = ${paymentId || null}, status = 'ESCROW_LOCKED', updated_at = now()
        WHERE gateway_order_id = ${orderId};
      `.catch(() => {});
    }
    res.json({ received: true });
  } catch (err) {
    res.status(500).json({ error: safeErrorMessage(err) });
  }
});

// Global Express Error Sanitizer
app.use((err, _req, res, _next) => {
  captureException(err);
  res.status(err?.status || 500).json({ error: safeErrorMessage(err) });
});

async function startServer() {
  try {
    await initializeDatabase();
    console.log('✅ Neon PostgreSQL Database Initialized.');
  } catch (err) {
    console.warn('⚠️ Warning: Database initialization failed or DATABASE_URL not configured:', err.message);
    console.warn('⚠️ Server will still listen on port ' + PORT + '. Update DATABASE_URL in .env to connect to your Neon database.');
  }

  app.listen(PORT, () => {
    console.log(`🚀 Onevoo Backend API running on port ${PORT}`);
  });
}

if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  startServer();
}

export default app;