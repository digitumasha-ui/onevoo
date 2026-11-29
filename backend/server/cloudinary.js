import { v2 as cloudinary } from 'cloudinary';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to extract Cloudinary config from .env across all possible workspace levels
function parseCloudinaryConfig() {
  const envCandidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '../../../.env'),
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../.env'),
  ];
  const envPath = envCandidates.find((p) => fs.existsSync(p));
  let apiKey = process.env.CLOUDINARY_API_KEY || process.env['api key'] || process.env.API_KEY || '';
  let apiSecret = process.env.CLOUDINARY_API_SECRET || process.env['api secret'] || process.env.API_SECRET || '';
  let cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUD_NAME || process.env.CLOUDINARY_NAME || '';
  let cloudinaryUrl = process.env.CLOUDINARY_URL || '';

  if (envPath && fs.existsSync(envPath)) {
    try {
      const content = fs.readFileSync(envPath, 'utf-8');
      const lines = content.split('\n');

      for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;

        const apiKeyMatch = trimmed.match(/^(?:CLOUDINARY_API_KEY|api\s*key)\s*=\s*(.*)$/i);
        if (apiKeyMatch && !apiKey) {
          apiKey = apiKeyMatch[1].replace(/^["']|["'];?$/g, '').trim();
        }

        const apiSecretMatch = trimmed.match(/^(?:CLOUDINARY_API_SECRET|api\s*secret)\s*=\s*(.*)$/i);
        if (apiSecretMatch && !apiSecret) {
          apiSecret = apiSecretMatch[1].replace(/^["']|["'];?$/g, '').trim();
        }

        const cloudNameMatch = trimmed.match(/^(?:CLOUDINARY_CLOUD_NAME|cloud_name|cloud\s*name)\s*=\s*(.*)$/i);
        if (cloudNameMatch && !cloudName) {
          cloudName = cloudNameMatch[1].replace(/^["']|["'];?$/g, '').trim();
        }

        const urlMatch = trimmed.match(/^CLOUDINARY_URL\s*=\s*(.*)$/i);
        if (urlMatch && !cloudinaryUrl) {
          cloudinaryUrl = urlMatch[1].replace(/^["']|["'];?$/g, '').trim();
        }
      }
    } catch (e) {
      console.warn('⚠️ Note reading .env for Cloudinary:', e.message);
    }
  }

  if (cloudinaryUrl) {
    const urlPatternMatch = cloudinaryUrl.match(/cloudinary:\/\/([^:]+):([^@]+)@(.+)/);
    if (urlPatternMatch) {
      if (!apiKey) apiKey = urlPatternMatch[1];
      if (!apiSecret) apiSecret = urlPatternMatch[2];
      if (!cloudName) cloudName = urlPatternMatch[3];
    } else if (!cloudName) {
      const match = cloudinaryUrl.match(/@([^@]+)$/);
      if (match) cloudName = match[1];
    }
  }

  if (!cloudName) {
    cloudName = 'db4grmmiw';
  }

  return { apiKey, apiSecret, cloudName, cloudinaryUrl };
}

const config = parseCloudinaryConfig();

cloudinary.config({
  cloud_name: config.cloudName,
  api_key: config.apiKey,
  api_secret: config.apiSecret,
  secure: true,
});

export function isCloudinaryConfigured() {
  return Boolean(config.apiKey && config.apiSecret && config.cloudName);
}

console.log(
  `☁️ Cloudinary configured (Cloud: ${config.cloudName}, API Key: ${
    config.apiKey ? config.apiKey.slice(0, 4) + '...' + config.apiKey.slice(-4) : 'none'
  })`
);

/**
 * Derive a deterministic, safe folder key per user profile.
 * Ensures every creator's uploaded stories and thumbnails are isolated under:
 *   onevoo/profiles/<userKey>/stories
 *   onevoo/profiles/<userKey>/thumbnails
 */
export function buildUserProfileKey({ userId, creatorEmail, creatorHandle } = {}) {
  if (userId) {
    return `uid_${String(userId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36)}`;
  }
  if (creatorEmail) {
    const emailHash = crypto
      .createHash('sha256')
      .update(String(creatorEmail).toLowerCase().trim())
      .digest('hex')
      .slice(0, 16);
    return `usr_${emailHash}`;
  }
  const cleanHandle = String(creatorHandle || 'creator')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 24);
  return `hdl_${cleanHandle || 'creator'}`;
}

/**
 * Generate a signed HTTPS Cloudinary delivery URL for authenticated or public assets.
 */
export function getSignedMediaUrl(publicId, resourceType = 'video', deliveryType = 'authenticated') {
  if (!publicId || !isCloudinaryConfigured()) return null;
  const options = {
    resource_type: resourceType,
    type: deliveryType,
    secure: true,
    sign_url: deliveryType === 'authenticated' || deliveryType === 'private',
  };
  if (resourceType === 'video') {
    options.format = 'mp4';
  }
  return cloudinary.url(publicId, options);
}

/**
 * Upload a video buffer to Cloudinary under the user's isolated profile folder
 * with `type: 'authenticated'` so unsigned raw URLs cannot be guessed.
 */
export async function uploadVideoToCloudinary(buffer, options = {}) {
  const userKey = buildUserProfileKey(options);
  const folder = options.folder || `onevoo/profiles/${userKey}/stories`;
  const deliveryType = options.deliveryType || 'authenticated';
  const emailHash = options.creatorEmail
    ? crypto.createHash('sha256').update(String(options.creatorEmail).toLowerCase().trim()).digest('hex').slice(0, 16)
    : 'anonymous';

  const contextObj = {
    user_key: userKey,
    creator_handle: String(options.creatorHandle || '').replace(/[|=]/g, '').slice(0, 40),
    email_hash: emailHash,
    moderation_status: 'PENDING',
    title: String(options.title || 'Story').replace(/[|=]/g, '').slice(0, 80),
  };

  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured()) {
      console.warn('⚠️ Cloudinary credentials incomplete. Falling back to local streamable asset.');
      return resolve(generateLocalOrFallbackReel(buffer, options));
    }

    let finished = false;
    const timeout = setTimeout(() => {
      if (!finished) {
        finished = true;
        console.warn('⚠️ Cloudinary video upload stream timed out (25s threshold).');
        reject(new Error('Cloudinary video upload timed out. Please try a smaller clip or retry.'));
      }
    }, 25000);

    const uploadOptions = {
      resource_type: 'video',
      type: deliveryType,
      folder,
      public_id: options.publicId || `story_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      overwrite: false,
      unique_filename: true,
      tags: ['onevoo', 'story', `profile_${userKey}`, 'status_pending'],
      context: contextObj,
    };

    const uploadStream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);

      if (error) {
        console.error('Cloudinary video upload error:', error.message || error);
        return reject(new Error(`Cloudinary upload failed: ${error.message || 'Unknown error'}`));
      }

      const signedVideoUrl =
        deliveryType === 'authenticated'
          ? getSignedMediaUrl(result.public_id, 'video', 'authenticated')
          : result.secure_url;

      const signedThumbUrl = cloudinary.url(result.public_id, {
        resource_type: 'video',
        type: deliveryType,
        sign_url: deliveryType === 'authenticated',
        secure: true,
        format: 'jpg',
        width: 450,
        height: 800,
        crop: 'fill',
        start_offset: '1',
      });

      resolve({
        videoUrl: signedVideoUrl || result.secure_url,
        publicId: result.public_id,
        deliveryType,
        profileFolder: folder,
        thumbnailUrl: signedThumbUrl,
        duration: result.duration || 15,
        format: result.format,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
        isCloudinary: true,
      });
    });

    uploadStream.end(buffer);
  });
}

/**
 * Upload a custom thumbnail image buffer to Cloudinary under the user's isolated profile folder.
 */
export async function uploadImageToCloudinary(buffer, options = {}) {
  const userKey = buildUserProfileKey(options);
  const folder = options.folder || `onevoo/profiles/${userKey}/thumbnails`;
  const deliveryType = options.deliveryType || 'authenticated';

  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured()) {
      return resolve({
        imageUrl: options.fallbackUrl || '/onevoo-logo.webp',
        publicId: `thumb_local_${Date.now()}`,
        isCloudinary: false,
      });
    }

    const uploadOptions = {
      resource_type: 'image',
      type: deliveryType,
      folder,
      public_id: options.publicId || `thumb_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      tags: ['onevoo', 'thumbnail', `profile_${userKey}`],
      transformation: [{ width: 600, height: 1066, crop: 'fill', gravity: 'auto', quality: 'auto', fetch_format: 'webp' }],
    };

    const uploadStream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
      if (error) {
        console.error('Cloudinary image upload error:', error.message || error);
        return reject(new Error(`Cloudinary thumbnail upload failed: ${error.message || 'Unknown error'}`));
      }

      const signedImageUrl =
        deliveryType === 'authenticated'
          ? cloudinary.url(result.public_id, {
              resource_type: 'image',
              type: 'authenticated',
              sign_url: true,
              secure: true,
            })
          : result.secure_url;

      resolve({
        imageUrl: signedImageUrl || result.secure_url,
        publicId: result.public_id,
        deliveryType,
        width: result.width,
        height: result.height,
        isCloudinary: true,
      });
    });

    uploadStream.end(buffer);
  });
}

/**
 * Update Cloudinary asset moderation tags/context when approved or rejected.
 */
export async function updateCloudinaryStoryStatus(publicId, status = 'APPROVED') {
  if (!publicId || !isCloudinaryConfigured() || String(publicId).startsWith('reel_local_')) {
    return null;
  }
  try {
    const normalized = String(status).toUpperCase();
    await cloudinary.uploader.replace_tag(
      normalized === 'APPROVED' ? 'status_approved' : 'status_rejected',
      [publicId],
      { resource_type: 'video', type: 'authenticated' }
    );
    await cloudinary.uploader.add_context(`moderation_status=${normalized}`, [publicId], {
      resource_type: 'video',
      type: 'authenticated',
    });
    return true;
  } catch (err) {
    console.warn('⚠️ Could not update Cloudinary asset metadata:', err.message);
    return false;
  }
}

/**
 * Delete a story/reel or thumbnail asset from Cloudinary when a user deletes their submission.
 */
export async function deleteFromCloudinary(publicId, resourceType = 'video') {
  if (!publicId || !isCloudinaryConfigured() || String(publicId).startsWith('reel_local_') || String(publicId).startsWith('thumb_local_')) {
    return false;
  }
  try {
    // Try authenticated first, then standard upload type
    const res = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, type: 'authenticated', invalidate: true });
    if (res?.result === 'not found') {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, type: 'upload', invalidate: true });
    }
    return true;
  } catch (err) {
    console.warn(`⚠️ Failed to delete Cloudinary asset (${publicId}):`, err.message);
    return false;
  }
}

function generateLocalOrFallbackReel(buffer, _options = {}) {
  return {
    videoUrl: '',
    publicId: `reel_local_${Date.now()}`,
    thumbnailUrl: '/onevoo-logo.webp',
    duration: 15,
    format: 'mp4',
    bytes: buffer ? buffer.length : 0,
    width: 1080,
    height: 1920,
    isCloudinary: false,
  };
}

export { cloudinary, config as cloudinaryConfig };
