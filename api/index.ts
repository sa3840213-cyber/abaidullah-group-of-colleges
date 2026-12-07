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
      error: `Google Admin sign-in (${BOOTSTRAP_ADMIN_EMAIL}) is required for Cloudinary operations.`,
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
      error: `Only verified Firebase administrators (${BOOTSTRAP_ADMIN_EMAIL}) can upload or delete Cloudinary images.`,
    });
    return;
  }
  next();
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

  return app;
}

const app = createApiApp();
export default app;
