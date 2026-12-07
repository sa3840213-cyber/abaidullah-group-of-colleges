import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const IS_VERCEL = Boolean(process.env.VERCEL);
const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));

// Use OS temp directory on Vercel (deployment filesystem is read-only) and local generated_media elsewhere
const MEDIA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'abaidullah-college-generated-media')
  : path.resolve(process.cwd(), 'generated_media');

function ensureMediaDir(): void {
  try {
    if (!fs.existsSync(MEDIA_DIR)) {
      fs.mkdirSync(MEDIA_DIR, { recursive: true });
    }
  } catch {
    // Directory creation may fail on restricted filesystems; handled per-request
  }
}

ensureMediaDir();

const BOOTSTRAP_ADMIN_EMAIL = 'sa3840213@gmail.com';

// Read Firebase web config for verifying Firebase ID tokens on server endpoints
let firebaseApiKey = process.env.FIREBASE_API_KEY?.trim() || '';
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID?.trim() || '';
let firestoreDatabaseId = process.env.FIRESTORE_DATABASE_ID?.trim() || '(default)';

const fbConfigCandidates = [
  path.resolve(process.cwd(), 'firebase-applet-config.json'),
  path.resolve(CURRENT_DIR, '..', 'firebase-applet-config.json'),
];

for (const fbConfigPath of fbConfigCandidates) {
  try {
    if (fs.existsSync(fbConfigPath)) {
      const parsed = JSON.parse(fs.readFileSync(fbConfigPath, 'utf-8')) as {
        apiKey?: unknown;
        projectId?: unknown;
        firestoreDatabaseId?: unknown;
      };
      if (!firebaseApiKey && typeof parsed.apiKey === 'string') {
        firebaseApiKey = parsed.apiKey;
      }
      if (!firebaseProjectId && typeof parsed.projectId === 'string') {
        firebaseProjectId = parsed.projectId;
      }
      if (
        firestoreDatabaseId === '(default)' &&
        typeof parsed.firestoreDatabaseId === 'string' &&
        parsed.firestoreDatabaseId
      ) {
        firestoreDatabaseId = parsed.firestoreDatabaseId;
      }
      break;
    }
  } catch {
    // Try next candidate path
  }
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Server-side credential verification with scrypt
const SCRYPT_SALT = crypto.randomBytes(16);
const activeUsername = process.env.ADMIN_DEMO_USERNAME?.trim() || 'admin';
let activePasswordHash = crypto.scryptSync(
  process.env.ADMIN_DEMO_PASSWORD?.trim() || 'admin123',
  SCRYPT_SALT,
  64
);

function verifyPassword(password: string): boolean {
  const candidate = crypto.scryptSync(password, SCRYPT_SALT, 64);
  return crypto.timingSafeEqual(candidate, activePasswordHash);
}

function verifyUsername(username: string): boolean {
  const a = Buffer.from(username, 'utf-8');
  const b = Buffer.from(activeUsername, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyServerToken(token: string): { sub: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      exp?: unknown;
      sub?: unknown;
    };
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) return null;
    if (typeof decoded.sub !== 'string') return null;
    return { sub: decoded.sub };
  } catch {
    return null;
  }
}

async function verifyFirebaseAdmin(
  idToken: string
): Promise<{ uid: string; email: string } | null> {
  if (!firebaseApiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user?.email || !user?.emailVerified) {
      return null;
    }

    if (user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
      return { uid: user.localId, email: user.email };
    }

    if (firebaseProjectId) {
      const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseProjectId
      )}/databases/${encodeURIComponent(
        firestoreDatabaseId
      )}/documents/admins/${encodeURIComponent(user.localId)}`;
      const adminRes = await fetch(adminDocUrl, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (adminRes.ok) {
        return { uid: user.localId, email: user.email };
      }
    }

    return null;
  } catch {
    return null;
  }
}

async function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (verifyServerToken(token)) {
    next();
    return;
  }
  const firebaseAdmin = await verifyFirebaseAdmin(token);
  if (firebaseAdmin) {
    next();
    return;
  }
  res.status(401).json({ error: 'Invalid or expired admin session.' });
}

async function requireFirebaseAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: `Google Admin sign-in (${BOOTSTRAP_ADMIN_EMAIL}) is required for this operation.`,
    });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }
  const firebaseAdmin = await verifyFirebaseAdmin(token);
  if (!firebaseAdmin) {
    res.status(403).json({
      error: `Only verified Firebase administrators (${BOOTSTRAP_ADMIN_EMAIL}) are authorized to access this resource.`,
    });
    return;
  }
  res.locals.firebaseAdmin = firebaseAdmin;
  res.locals.firebaseIdToken = token;
  next();
}

// Inquiry validation, spam protection, and Firestore REST helpers (no admin secrets needed)
const INQUIRY_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^[0-9+\-() .]{5,40}$/;

const RATE_WINDOW_SHORT_MS = 10 * 60 * 1000; // 10 minutes
const RATE_MAX_SHORT = 5;
const RATE_WINDOW_LONG_MS = 60 * 60 * 1000; // 1 hour
const RATE_MAX_LONG = 20;
const DUPLICATE_WINDOW_MS = 2 * 60 * 1000; // 2 minutes
const MIN_FORM_FILL_MS = 800;

const ipSubmissionTimestamps = new Map<string, number[]>();
const recentInquiryFingerprints = new Map<string, number>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 128);
  } else if (Array.isArray(forwarded) && forwarded.length > 0) {
    const first = forwarded[0]?.split(',')[0]?.trim();
    if (first) return first.slice(0, 128);
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim().slice(0, 128);
  }
  return (req.socket?.remoteAddress || 'unknown').slice(0, 128);
}

function pruneRateLimitMaps(now: number): void {
  if (ipSubmissionTimestamps.size > 1000) {
    for (const [ip, stamps] of ipSubmissionTimestamps.entries()) {
      const kept = stamps.filter((t) => now - t < RATE_WINDOW_LONG_MS);
      if (kept.length === 0) {
        ipSubmissionTimestamps.delete(ip);
      } else {
        ipSubmissionTimestamps.set(ip, kept);
      }
    }
  }
  if (recentInquiryFingerprints.size > 1000) {
    for (const [fp, ts] of recentInquiryFingerprints.entries()) {
      if (now - ts >= DUPLICATE_WINDOW_MS) {
        recentInquiryFingerprints.delete(fp);
      }
    }
  }
}

function checkInquiryRateLimit(ip: string, now: number): { allowed: boolean; retryAfterSec?: number } {
  pruneRateLimitMaps(now);
  const existing = (ipSubmissionTimestamps.get(ip) || []).filter(
    (t) => now - t < RATE_WINDOW_LONG_MS
  );
  const recentShort = existing.filter((t) => now - t < RATE_WINDOW_SHORT_MS);
  if (recentShort.length >= RATE_MAX_SHORT) {
    const oldestShort = recentShort[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_SHORT_MS - (now - oldestShort)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  if (existing.length >= RATE_MAX_LONG) {
    const oldestLong = existing[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_LONG_MS - (now - oldestLong)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true };
}

function recordInquirySubmission(ip: string, fingerprint: string, now: number): void {
  const existing = (ipSubmissionTimestamps.get(ip) || []).filter(
    (t) => now - t < RATE_WINDOW_LONG_MS
  );
  existing.push(now);
  ipSubmissionTimestamps.set(ip, existing);
  recentInquiryFingerprints.set(fingerprint, now);
}

function sanitizeTextField(val: unknown, preserveNewlines = false): string | null {
  if (val === undefined || val === null) return '';
  if (typeof val !== 'string') return null;
  // Strip ASCII control characters (optionally keeping \n and \t for messages)
  const cleaned = preserveNewlines
    ? val.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    : val.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ');
  return cleaned.trim();
}

function getFirestoreDocumentsBase(): string | null {
  if (!firebaseProjectId) return null;
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseProjectId
  )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents`;
}

interface FirestoreRestDoc {
  name?: string;
  fields?: Record<string, { stringValue?: string; timestampValue?: string }>;
  createTime?: string;
}

function mapFirestoreDocToInquiry(doc: FirestoreRestDoc) {
  const name = typeof doc.name === 'string' ? doc.name : '';
  const id = name.split('/').pop() || '';
  const f = doc.fields || {};
  const rawType = f.type?.stringValue;
  const rawStatus = f.status?.stringValue;
  return {
    id,
    type: rawType === 'contact' ? 'contact' : 'admission',
    studentName: f.studentName?.stringValue || '',
    fatherName: f.fatherName?.stringValue || '',
    phone: f.phone?.stringValue || '',
    email: f.email?.stringValue || '',
    program: f.program?.stringValue || '',
    previousMarks: f.previousMarks?.stringValue || '',
    message: f.message?.stringValue || '',
    status: rawStatus === 'read' ? 'read' : 'unread',
    createdAtIso: f.createdAt?.timestampValue || doc.createTime || new Date().toISOString(),
  };
}

const CLOUDINARY_FOLDER_MAP = {
  hero: 'abaidullah-college/hero',
  gallery: 'abaidullah-college/gallery',
  faculty: 'abaidullah-college/faculty',
} as const;

type CloudinaryUploadTarget = keyof typeof CLOUDINARY_FOLDER_MAP;

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || 'p1xihjga';
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || '194296158396943';
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';
  return { cloudName, apiKey, apiSecret };
}

function signCloudinaryParams(
  params: Record<string, string | number | boolean>,
  apiSecret: string
): string {
  const sorted = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto
    .createHash('sha1')
    .update(`${sorted}${apiSecret}`)
    .digest('hex');
}

export function createApiApp(): Express {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // Safely serve generated/uploaded media files with strict path confinement
  app.get('/generated/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const resolvedPath = path.resolve(MEDIA_DIR, rawName);
    if (!resolvedPath.startsWith(MEDIA_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Media file not found.' });
      return;
    }
    res.sendFile(resolvedPath);
  });

  // Demo Admin Authentication
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }
    if (!verifyUsername(username.trim()) || !verifyPassword(password)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }
    const token = signToken(username.trim());
    res.json({ token, username: username.trim() });
  });

  app.post('/api/admin/change-password', requireAdminAuth, (req: Request, res: Response) => {
    const { newPassword } = req.body ?? {};
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: 'New password must be between 6 and 100 characters.' });
      return;
    }
    activePasswordHash = crypto.scryptSync(newPassword, SCRYPT_SALT, 64);
    res.json({ ok: true });
  });

  // Upload image file safely to generated_media
  app.post('/api/media/upload', requireAdminAuth, (req: Request, res: Response) => {
    const { dataUrl } = req.body ?? {};
    if (typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Image data is required.' });
      return;
    }
    const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are supported.' });
      return;
    }
    const mime = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.byteLength > 8 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be 8 MB or smaller.' });
      return;
    }
    ensureMediaDir();
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const filename = `upload_${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(MEDIA_DIR, filename);
    if (!targetPath.startsWith(MEDIA_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid destination path.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    res.json({ imageUrl: `/generated/${filename}`, mimeType: mime });
  });

  // High-Resolution Image Generation using gemini-3-pro-image-preview (1K, 2K, 4K)
  app.post('/api/generate-image', requireAdminAuth, async (req: Request, res: Response) => {
    const { prompt, imageSize = '1K', aspectRatio = '16:9' } = req.body ?? {};

    if (typeof prompt !== 'string' || prompt.trim().length < 3 || prompt.trim().length > 1000) {
      res.status(400).json({ error: 'Prompt must be between 3 and 1000 characters.' });
      return;
    }
    if (!['1K', '2K', '4K'].includes(imageSize)) {
      res.status(400).json({ error: 'Image size must be 1K, 2K, or 4K.' });
      return;
    }
    if (!['1:1', '3:4', '4:3', '16:9', '9:16'].includes(aspectRatio)) {
      res.status(400).json({ error: 'Unsupported aspect ratio.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(400).json({
        error: 'A Gemini API key is not configured in environment secrets. Please configure GEMINI_API_KEY with a billing-enabled key for gemini-3-pro-image-preview.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
          parts: [{ text: prompt.trim() }],
        },
        config: {
          imageConfig: {
            aspectRatio,
            imageSize,
          },
        },
      });

      let base64Data: string | null = null;
      let mimeType = 'image/png';
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          base64Data = part.inlineData.data;
          mimeType = part.inlineData.mimeType || 'image/png';
          break;
        }
      }

      if (!base64Data) {
        res.status(502).json({
          error: 'The model did not return an image. Please refine your prompt and try again.',
        });
        return;
      }

      ensureMediaDir();
      const ext =
        mimeType.includes('jpeg') || mimeType.includes('jpg')
          ? 'jpg'
          : mimeType.includes('webp')
          ? 'webp'
          : 'png';
      const filename = `ai_${imageSize.toLowerCase()}_${crypto.randomUUID()}.${ext}`;
      const targetPath = path.resolve(MEDIA_DIR, filename);
      if (!targetPath.startsWith(MEDIA_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid output path.' });
        return;
      }
      fs.writeFileSync(targetPath, Buffer.from(base64Data, 'base64'));

      res.json({
        imageUrl: `/generated/${filename}`,
        resolution: imageSize,
        aspectRatio,
        mimeType,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Image generation failed.';
      if (
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID') ||
        message.includes('403')
      ) {
        res.status(403).json({
          error: 'The configured GEMINI_API_KEY was rejected or requires billing enabled for gemini-3-pro-image-preview.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Quota exceeded for gemini-3-pro-image-preview. Select a billing-enabled API key or retry later.',
        });
        return;
      }
      res.status(500).json({ error: message });
    }
  });

  // Check Cloudinary readiness for verified Firebase Admin
  app.get('/api/cloudinary/status', requireFirebaseAdmin, (_req: Request, res: Response) => {
    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    res.json({
      configured: Boolean(cloudName && apiKey && apiSecret),
      cloudName,
    });
  });

  // Generate a short-lived signed upload payload for Cloudinary (Admin only)
  app.post('/api/cloudinary/sign', requireFirebaseAdmin, (req: Request, res: Response) => {
    const { folder } = req.body ?? {};
    if (
      typeof folder !== 'string' ||
      !Object.prototype.hasOwnProperty.call(CLOUDINARY_FOLDER_MAP, folder)
    ) {
      res.status(400).json({ error: 'Invalid upload folder target.' });
      return;
    }

    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    if (!apiSecret) {
      res.status(503).json({
        error:
          'CLOUDINARY_API_SECRET is not configured in backend environment secrets. Add it in your hosting Environment Variables and redeploy/restart.',
      });
      return;
    }

    const targetFolder = CLOUDINARY_FOLDER_MAP[folder as CloudinaryUploadTarget];
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams(
      {
        folder: targetFolder,
        timestamp,
      },
      apiSecret
    );

    res.json({
      signature,
      timestamp,
      apiKey,
      cloudName,
      folder: targetFolder,
    });
  });

  // Delete a previously uploaded image from Cloudinary (Admin only)
  app.post('/api/cloudinary/delete', requireFirebaseAdmin, async (req: Request, res: Response) => {
    const { publicId } = req.body ?? {};
    if (
      typeof publicId !== 'string' ||
      publicId.length === 0 ||
      publicId.length > 300 ||
      !/^abaidullah-college\/(hero|gallery|faculty)\/[a-zA-Z0-9_.-]+$/.test(publicId)
    ) {
      res.status(400).json({ error: 'Invalid Cloudinary public ID.' });
      return;
    }

    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    if (!apiSecret) {
      res.status(503).json({
        error: 'CLOUDINARY_API_SECRET is not configured in backend environment secrets.',
      });
      return;
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams(
      {
        invalidate: 'true',
        public_id: publicId,
        timestamp,
      },
      apiSecret
    );

    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            public_id: publicId,
            invalidate: 'true',
            api_key: apiKey,
            timestamp: String(timestamp),
            signature,
          }),
        }
      );

      const data = (await response.json()) as {
        result?: string;
        error?: { message?: string };
      };

      if (!response.ok || data.error) {
        res.status(502).json({
          error: data.error?.message || 'Cloudinary delete request failed.',
        });
        return;
      }

      res.json({ ok: true, result: data.result || 'ok' });
    } catch (err: unknown) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to delete Cloudinary image.',
      });
    }
  });

  // Public endpoint: submit an admission or contact inquiry to central Cloud Firestore
  app.post('/api/inquiries', async (req: Request, res: Response) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Invalid inquiry payload.' });
      return;
    }

    const body = req.body as Record<string, unknown>;

    // Reject spam bots silently when hidden honeypot field is filled
    const honeypot =
      typeof body.website === 'string'
        ? body.website.trim()
        : typeof body.company === 'string'
        ? body.company.trim()
        : '';
    if (honeypot.length > 0) {
      res.status(200).json({
        ok: true,
        id: 'ignored',
        createdAtIso: new Date().toISOString(),
        message: 'Inquiry received.',
      });
      return;
    }

    // Soft timing check when browser provides formStartedAt timestamp
    if (typeof body.formStartedAt === 'number' && Number.isFinite(body.formStartedAt)) {
      const elapsed = Date.now() - body.formStartedAt;
      if (elapsed >= 0 && elapsed < MIN_FORM_FILL_MS) {
        res.status(400).json({
          error: 'Please review your details for a moment before submitting the form.',
        });
        return;
      }
    }

    const rawType = body.type;
    if (rawType !== 'admission' && rawType !== 'contact') {
      res.status(400).json({ error: 'Inquiry type must be "admission" or "contact".' });
      return;
    }

    const studentName = sanitizeTextField(body.studentName);
    const fatherName = sanitizeTextField(body.fatherName);
    const phone = sanitizeTextField(body.phone);
    const email = sanitizeTextField(body.email);
    const program = sanitizeTextField(body.program);
    const previousMarks = sanitizeTextField(body.previousMarks);
    const message = sanitizeTextField(body.message, true);

    if (
      studentName === null ||
      fatherName === null ||
      phone === null ||
      email === null ||
      program === null ||
      previousMarks === null ||
      message === null
    ) {
      res.status(400).json({ error: 'All inquiry fields must be plain text values.' });
      return;
    }

    if (studentName.length < 2 || studentName.length > 120) {
      res.status(400).json({
        error: 'Please enter a full name between 2 and 120 characters.',
      });
      return;
    }
    if (fatherName.length > 120) {
      res.status(400).json({
        error: 'Father or guardian name must be 120 characters or fewer.',
      });
      return;
    }

    const phoneDigits = phone.replace(/\D/g, '');
    if (
      phone.length < 5 ||
      phone.length > 40 ||
      !PHONE_CHARS_REGEX.test(phone) ||
      phoneDigits.length < 7 ||
      phoneDigits.length > 16
    ) {
      res.status(400).json({
        error: 'Please enter a valid contact phone number (at least 7 digits).',
      });
      return;
    }

    if (email.length > 120 || (email.length > 0 && !SIMPLE_EMAIL_REGEX.test(email))) {
      res.status(400).json({
        error: 'Please enter a valid email address or leave the field blank.',
      });
      return;
    }
    if (program.length > 120) {
      res.status(400).json({ error: 'Program name must be 120 characters or fewer.' });
      return;
    }
    if (previousMarks.length > 60) {
      res.status(400).json({ error: 'Previous marks must be 60 characters or fewer.' });
      return;
    }
    if (message.length > 2000) {
      res.status(400).json({ error: 'Message must be 2000 characters or fewer.' });
      return;
    }
    if (rawType === 'contact' && message.length < 2) {
      res.status(400).json({ error: 'Please enter a short message before sending.' });
      return;
    }

    const now = Date.now();
    const clientIp = getClientIp(req);
    const rateCheck = checkInquiryRateLimit(clientIp, now);
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSec || 60));
      res.status(429).json({
        error:
          'Too many inquiries submitted from your connection. Please wait a few minutes before trying again or contact us via WhatsApp.',
      });
      return;
    }

    // Prevent accidental double-submits of the same inquiry within 2 minutes
    const fingerprint = `${rawType}|${phoneDigits}|${studentName.toLowerCase()}`;
    const lastSeen = recentInquiryFingerprints.get(fingerprint);
    if (lastSeen !== undefined && now - lastSeen < DUPLICATE_WINDOW_MS) {
      res.status(429).json({
        error:
          'This inquiry was already submitted a moment ago. Please wait a couple of minutes before submitting again.',
      });
      return;
    }

    const docsBase = getFirestoreDocumentsBase();
    if (!docsBase) {
      res.status(503).json({
        error: 'Database configuration is unavailable. Please try again shortly or reach us on WhatsApp.',
      });
      return;
    }

    const inquiryId = `inq_${crypto.randomUUID()}`;
    const documentName = `projects/${firebaseProjectId}/databases/${firestoreDatabaseId}/documents/inquiries/${inquiryId}`;

    try {
      const commitRes = await fetch(`${docsBase}:commit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          writes: [
            {
              currentDocument: { exists: false },
              update: {
                name: documentName,
                fields: {
                  type: { stringValue: rawType },
                  studentName: { stringValue: studentName },
                  fatherName: { stringValue: fatherName },
                  phone: { stringValue: phone },
                  email: { stringValue: email },
                  program: { stringValue: program },
                  previousMarks: { stringValue: previousMarks },
                  message: { stringValue: message },
                  status: { stringValue: 'unread' },
                },
              },
              updateTransforms: [
                {
                  fieldPath: 'createdAt',
                  setToServerValue: 'REQUEST_TIME',
                },
              ],
            },
          ],
        }),
      });

      if (!commitRes.ok) {
        const statusCode = commitRes.status === 400 || commitRes.status === 403 ? 400 : 502;
        res.status(statusCode).json({
          error:
            statusCode === 400
              ? 'Your inquiry could not be validated by the database. Please double-check your entries and try again.'
              : 'Could not save your inquiry to the database right now. Please try again or contact us via WhatsApp.',
        });
        return;
      }

      const commitData = (await commitRes.json()) as {
        commitTime?: string;
        writeResults?: Array<{ updateTime?: string }>;
      };
      const createdAtIso =
        commitData.writeResults?.[0]?.updateTime ||
        commitData.commitTime ||
        new Date().toISOString();

      recordInquirySubmission(clientIp, fingerprint, now);

      res.status(201).json({
        ok: true,
        id: inquiryId,
        createdAtIso,
        message: 'Your inquiry has been submitted successfully.',
      });
    } catch {
      res.status(503).json({
        error:
          'Unable to reach the college database right now. Please try again in a moment or send your inquiry via WhatsApp.',
      });
    }
  });

  // Admin-only endpoint: list inquiries from central Cloud Firestore (enforced by Firebase ID token)
  app.get('/api/inquiries', requireFirebaseAdmin, async (_req: Request, res: Response) => {
    const docsBase = getFirestoreDocumentsBase();
    const idToken = typeof res.locals.firebaseIdToken === 'string' ? res.locals.firebaseIdToken : '';
    if (!docsBase || !idToken) {
      res.status(503).json({ error: 'Database configuration is unavailable.' });
      return;
    }

    try {
      const queryRes = await fetch(`${docsBase}:runQuery`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'inquiries' }],
            orderBy: [
              {
                field: { fieldPath: 'createdAt' },
                direction: 'DESCENDING',
              },
            ],
            limit: 200,
          },
        }),
      });

      if (!queryRes.ok) {
        if (queryRes.status === 401 || queryRes.status === 403) {
          res.status(403).json({ error: 'Admin permission denied while reading inquiries.' });
          return;
        }
        res.status(502).json({ error: 'Failed to load inquiries from Cloud Firestore.' });
        return;
      }

      const rows = (await queryRes.json()) as Array<{ document?: FirestoreRestDoc }>;
      const inquiries = rows
        .filter((row) => Boolean(row.document?.name))
        .map((row) => mapFirestoreDocToInquiry(row.document!));

      res.setHeader('Cache-Control', 'no-store');
      res.json({ inquiries });
    } catch {
      res.status(503).json({ error: 'Unable to reach Cloud Firestore right now.' });
    }
  });

  // Admin-only endpoint: update inquiry read/unread status in central Cloud Firestore
  app.patch('/api/inquiries/:id', requireFirebaseAdmin, async (req: Request, res: Response) => {
    const inquiryId = String(req.params.id || '').trim();
    if (!INQUIRY_ID_REGEX.test(inquiryId)) {
      res.status(400).json({ error: 'Invalid inquiry ID.' });
      return;
    }

    const { status } = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      status?: unknown;
    };
    if (status !== 'read' && status !== 'unread') {
      res.status(400).json({ error: 'Status must be "read" or "unread".' });
      return;
    }

    const docsBase = getFirestoreDocumentsBase();
    const idToken = typeof res.locals.firebaseIdToken === 'string' ? res.locals.firebaseIdToken : '';
    if (!docsBase || !idToken) {
      res.status(503).json({ error: 'Database configuration is unavailable.' });
      return;
    }

    try {
      const patchUrl = `${docsBase}/inquiries/${encodeURIComponent(
        inquiryId
      )}?updateMask.fieldPaths=status&currentDocument.exists=true`;
      const patchRes = await fetch(patchUrl, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          fields: {
            status: { stringValue: status },
          },
        }),
      });

      if (patchRes.status === 404) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      if (!patchRes.ok) {
        res.status(patchRes.status === 403 ? 403 : 502).json({
          error: 'Could not update inquiry status in Cloud Firestore.',
        });
        return;
      }

      res.json({ ok: true, id: inquiryId, status });
    } catch {
      res.status(503).json({ error: 'Unable to reach Cloud Firestore right now.' });
    }
  });

  // Admin-only endpoint: delete an inquiry from central Cloud Firestore
  app.delete('/api/inquiries/:id', requireFirebaseAdmin, async (req: Request, res: Response) => {
    const inquiryId = String(req.params.id || '').trim();
    if (!INQUIRY_ID_REGEX.test(inquiryId)) {
      res.status(400).json({ error: 'Invalid inquiry ID.' });
      return;
    }

    const docsBase = getFirestoreDocumentsBase();
    const idToken = typeof res.locals.firebaseIdToken === 'string' ? res.locals.firebaseIdToken : '';
    if (!docsBase || !idToken) {
      res.status(503).json({ error: 'Database configuration is unavailable.' });
      return;
    }

    try {
      const deleteUrl = `${docsBase}/inquiries/${encodeURIComponent(inquiryId)}`;
      const deleteRes = await fetch(deleteUrl, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (!deleteRes.ok && deleteRes.status !== 404) {
        res.status(deleteRes.status === 403 ? 403 : 502).json({
          error: 'Could not delete inquiry from Cloud Firestore.',
        });
        return;
      }

      res.json({ ok: true, id: inquiryId });
    } catch {
      res.status(503).json({ error: 'Unable to reach Cloud Firestore right now.' });
    }
  });

  return app;
}

const app = createApiApp();
export default app;
