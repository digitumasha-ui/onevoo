import { S3Client, PutObjectCommand, HeadBucketCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

/**
 * ==============================================================================
 * CLOUDFLARE R2 OBJECT STORAGE MODULE (S3-COMPATIBLE, ZERO EGRESS FEES)
 * ==============================================================================
 * Designed for high-performance 9:16 video storage, creator reels, thumbnails,
 * and media assets with Cloudflare CDN edge distribution.
 * ==============================================================================
 */

let r2Client = null;

export function isR2Configured() {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET_NAME
  );
}

export function getR2Client() {
  if (r2Client) return r2Client;

  if (!isR2Configured()) {
    return null;
  }

  const accountId = process.env.R2_ACCOUNT_ID.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY.trim();

  r2Client = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  return r2Client;
}

/**
 * Get the public CDN URL for an R2 key
 */
export function getR2PublicUrl(key) {
  const customDomain = process.env.R2_PUBLIC_DOMAIN;
  if (customDomain) {
    const cleanDomain = customDomain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return `https://${cleanDomain}/${key}`;
  }

  const bucketName = process.env.R2_BUCKET_NAME || 'onevoo-media';
  return `https://pub-${process.env.R2_ACCOUNT_ID?.slice(0, 10) || 'media'}.r2.dev/${key}`;
}

/**
 * Upload a file buffer directly to Cloudflare R2
 */
export async function uploadToR2({
  buffer,
  key,
  contentType = 'application/octet-stream',
  bucketName = process.env.R2_BUCKET_NAME,
}) {
  const client = getR2Client();

  if (!client || !isR2Configured()) {
    console.log(`[Cloudflare R2] Simulation upload for key: ${key} (${buffer.length} bytes, type: ${contentType})`);
    return {
      success: true,
      mode: 'simulation',
      key,
      url: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&q=80`,
      message: 'Simulated R2 upload (configure R2 credentials in .env for live storage)',
    };
  }

  const targetBucket = bucketName || process.env.R2_BUCKET_NAME;
  const command = new PutObjectCommand({
    Bucket: targetBucket,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  });

  await client.send(command);
  const publicUrl = getR2PublicUrl(key);

  console.log(`[Cloudflare R2] Uploaded live object: ${key} -> ${publicUrl}`);

  return {
    success: true,
    mode: 'live',
    bucket: targetBucket,
    key,
    url: publicUrl,
  };
}

/**
 * Generate a pre-signed PUT URL for direct client-to-R2 uploads.
 * This prevents large video files from bottlenecking the Express server!
 */
export async function getPresignedR2UploadUrl({
  key,
  contentType = 'video/mp4',
  expiresIn = 3600, // 1 hour
  bucketName = process.env.R2_BUCKET_NAME,
}) {
  const client = getR2Client();

  if (!client || !isR2Configured()) {
    return {
      success: true,
      mode: 'simulation',
      uploadUrl: `${process.env.BACKEND_PUBLIC_URL || 'http://localhost:3001'}/api/public/videos/upload-simulated?key=${encodeURIComponent(key)}`,
      publicUrl: getR2PublicUrl(key),
      key,
      expiresIn,
      message: 'Simulation presigned URL (configure R2 credentials in .env for live Cloudflare R2)',
    };
  }

  const targetBucket = bucketName || process.env.R2_BUCKET_NAME;
  const command = new PutObjectCommand({
    Bucket: targetBucket,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn });
  const publicUrl = getR2PublicUrl(key);

  return {
    success: true,
    mode: 'live',
    uploadUrl,
    publicUrl,
    key,
    expiresIn,
  };
}

/**
 * Delete an object from Cloudflare R2
 */
export async function deleteFromR2(key, bucketName = process.env.R2_BUCKET_NAME) {
  const client = getR2Client();
  if (!client || !isR2Configured()) {
    return { success: true, mode: 'simulation' };
  }

  const command = new DeleteObjectCommand({
    Bucket: bucketName || process.env.R2_BUCKET_NAME,
    Key: key,
  });

  await client.send(command);
  return { success: true, mode: 'live' };
}

/**
 * Verify R2 connectivity and bucket accessibility
 */
export async function verifyR2Connection() {
  if (!isR2Configured()) {
    return {
      connected: false,
      mode: 'simulation',
      message: 'Cloudflare R2 credentials not configured. Using local/Cloudinary fallback.',
    };
  }

  const client = getR2Client();
  try {
    const bucketName = process.env.R2_BUCKET_NAME;
    const command = new HeadBucketCommand({ Bucket: bucketName });
    await client.send(command);

    return {
      connected: true,
      mode: 'live',
      bucket: bucketName,
      message: `Cloudflare R2 bucket "${bucketName}" is reachable and verified.`,
    };
  } catch (err) {
    console.warn('[Cloudflare R2] Bucket check failed:', err.message);
    return {
      connected: false,
      mode: 'error',
      message: `Cloudflare R2 connection failed: ${err.message}`,
    };
  }
}
