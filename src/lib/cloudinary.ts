import { BOOTSTRAP_ADMIN_EMAIL, auth } from './firebase';

export type CloudinaryFolderTarget = 'hero' | 'gallery' | 'faculty';

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
export const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

interface SignResponse {
  signature?: string;
  timestamp?: number;
  apiKey?: string;
  cloudName?: string;
  folder?: string;
  error?: string;
}

export function formatImageBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateImageFile(file: File): string | null {
  const typeValid =
    ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase()) ||
    ALLOWED_IMAGE_EXTENSIONS.test(file.name);
  if (!typeValid) {
    return 'Unsupported file format. Please select a JPG, JPEG, PNG, or WebP image.';
  }
  if (file.size <= 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return `File size (${formatImageBytes(file.size)}) exceeds the 5 MB limit. Please choose a smaller image.`;
  }
  return null;
}

async function getFreshFirebaseAdminToken(): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error(
      `Please sign in with your verified Google administrator account (${BOOTSTRAP_ADMIN_EMAIL}) to upload or delete images.`
    );
  }
  return currentUser.getIdToken(true);
}

export async function checkCloudinaryStatus(): Promise<{
  configured: boolean;
  cloudName?: string;
}> {
  const token = await getFreshFirebaseAdminToken();
  const res = await fetch('/api/cloudinary/status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    return { configured: false };
  }
  return (await res.json()) as { configured: boolean; cloudName?: string };
}

export async function uploadImageToCloudinary(
  file: File,
  folder: CloudinaryFolderTarget,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const token = await getFreshFirebaseAdminToken();

  const signRes = await fetch('/api/cloudinary/sign', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ folder }),
  });

  const signData = (await signRes.json()) as SignResponse;
  if (
    !signRes.ok ||
    !signData.signature ||
    !signData.timestamp ||
    !signData.apiKey ||
    !signData.cloudName ||
    !signData.folder
  ) {
    throw new Error(
      signData.error || 'Could not obtain a signed Cloudinary upload signature.'
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signData.apiKey);
  formData.append('timestamp', String(signData.timestamp));
  formData.append('signature', signData.signature);
  formData.append('folder', signData.folder);

  onProgress?.(0);

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName!)}/image/upload`
    );

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      try {
        const payload = JSON.parse(xhr.responseText || '{}') as {
          secure_url?: string;
          public_id?: string;
          width?: number;
          height?: number;
          format?: string;
          bytes?: number;
          error?: { message?: string };
        };

        if (xhr.status >= 200 && xhr.status < 300 && payload.secure_url && payload.public_id) {
          const normalizedUrl = payload.secure_url.startsWith('http://res.cloudinary.com/')
            ? `https://${payload.secure_url.slice('http://'.length)}`
            : payload.secure_url;
          onProgress?.(100);
          resolve({
            secureUrl: normalizedUrl,
            publicId: payload.public_id,
            width: payload.width,
            height: payload.height,
            format: payload.format,
            bytes: payload.bytes,
          });
        } else {
          reject(
            new Error(
              payload.error?.message || `Cloudinary upload failed (HTTP ${xhr.status}).`
            )
          );
        }
      } catch {
        reject(new Error(`Cloudinary returned an invalid response (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading image to Cloudinary.'));
    };

    xhr.send(formData);
  });
}

// Tracks URLs already verified and decoded in the current browser session
const verifiedImageUrls = new Set<string>();

export function isImageVerifiedInSession(url: string): boolean {
  return Boolean(url) && verifiedImageUrls.has(url);
}

export function markImageVerifiedInSession(url: string): void {
  if (url) {
    verifiedImageUrls.add(url);
  }
}

export function preloadImage(
  url: string,
  timeoutMs = 15000
): { promise: Promise<string>; cancel: () => void } {
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let img: HTMLImageElement | null = null;

  const cleanup = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (img) {
      img.onload = null;
      img.onerror = null;
    }
  };

  const promise = new Promise<string>((resolve, reject) => {
    if (!url) {
      reject(new Error('Empty image URL.'));
      return;
    }

    let settled = false;
    const finishOk = () => {
      if (settled || cancelled) return;
      settled = true;
      cleanup();
      verifiedImageUrls.add(url);
      resolve(url);
    };
    const finishErr = (reason: string) => {
      if (settled || cancelled) return;
      settled = true;
      cleanup();
      reject(new Error(reason));
    };

    img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (!img || img.naturalWidth <= 0) {
        finishErr('Image loaded with invalid dimensions.');
        return;
      }
      if (typeof img.decode === 'function') {
        img.decode().then(finishOk).catch(finishOk);
      } else {
        finishOk();
      }
    };
    img.onerror = () => {
      finishErr('Image failed to load.');
    };

    timer = setTimeout(() => {
      finishErr('Image loading timed out.');
    }, timeoutMs);

    img.src = url;

    // Handle images already decoded in browser memory/immutable disk cache synchronously
    if (img.complete && img.naturalWidth > 0) {
      finishOk();
    }
  });

  return {
    promise,
    cancel: () => {
      cancelled = true;
      cleanup();
    },
  };
}

export async function deleteCloudinaryImage(publicId?: string | null): Promise<void> {
  if (!publicId || !publicId.startsWith('abaidullah-college/')) return;
  const token = await getFreshFirebaseAdminToken();
  const res = await fetch('/api/cloudinary/delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ publicId }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Failed to delete Cloudinary image.');
  }
}
