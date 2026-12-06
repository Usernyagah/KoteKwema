/**
 * Cloudinary Image Upload & Delivery Utility
 * Free tier: 25GB storage, 25GB bandwidth/month
 */

export interface UploadResponse {
  secure_url: string;
  public_id: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
}

interface UploadOptions {
  folder?: string;
  maxWidth?: number;
  maxHeight?: number;
  quality?: 'auto' | number;
  format?: 'auto' | 'jpg' | 'png' | 'webp';
}

export interface ImageOptimizeOptions {
  width?: number;
  height?: number;
  crop?: 'limit' | 'fill' | 'fit' | 'scale';
  quality?: 'auto' | number;
  format?: 'auto' | 'jpg' | 'png' | 'webp' | 'avif';
}

/**
 * Upload image to Cloudinary
 */
export async function uploadImage(
  file: File,
  options: UploadOptions = {}
): Promise<UploadResponse> {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    const missing = [];
    if (!cloudName) missing.push('VITE_CLOUDINARY_CLOUD_NAME');
    if (!uploadPreset) missing.push('VITE_CLOUDINARY_UPLOAD_PRESET');
    throw new Error(
      `Cloudinary credentials not found. Missing: ${missing.join(', ')}. Please add them to your .env file and restart the dev server.`
    );
  }

  if (!file.type.startsWith('image/')) {
    throw new Error('File must be an image');
  }

  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    throw new Error('File size must be less than 10MB');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  if (options.folder) {
    formData.append('folder', options.folder);
  }

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const responseData = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMessage =
        responseData?.error?.message ||
        `Upload failed: ${response.status} ${response.statusText}`;

      if (response.status === 400) {
        if (errorMessage.includes('upload preset') || errorMessage.includes('preset')) {
          throw new Error(
            `Invalid upload preset. Please check VITE_CLOUDINARY_UPLOAD_PRESET in your environment variables. Error: ${errorMessage}`
          );
        }
        if (errorMessage.includes('unsigned')) {
          throw new Error(
            `Upload preset must be set to "Unsigned" mode in Cloudinary settings. Error: ${errorMessage}`
          );
        }
      }

      throw new Error(errorMessage);
    }

    if (!responseData) {
      throw new Error('Invalid response from Cloudinary');
    }

    return responseData as UploadResponse;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to upload image');
  }
}

/**
 * Upload multiple images
 */
export async function uploadImages(
  files: File[],
  options: UploadOptions = {}
): Promise<UploadResponse[]> {
  return Promise.all(files.map((file) => uploadImage(file, options)));
}

/**
 * Delete image from Cloudinary (requires signed uploads or admin API)
 */
export async function deleteImage(_publicId: string): Promise<void> {
  throw new Error('Delete functionality requires server-side Cloudinary Admin API');
}

function buildTransformationString(options: ImageOptimizeOptions | string): string {
  if (typeof options === 'string') {
    return options;
  }

  const parts: string[] = [
    `f_${options.format ?? 'auto'}`,
    `q_${options.quality ?? 'auto'}`,
  ];

  if (options.width) {
    parts.push(`w_${options.width}`);
  }
  if (options.height) {
    parts.push(`h_${options.height}`);
  }
  if (options.width || options.height) {
    parts.push(`c_${options.crop ?? 'limit'}`);
  }

  return parts.join(',');
}

/**
 * Return an optimized delivery URL for Cloudinary or Unsplash images.
 * Works with full Cloudinary URLs even when VITE_CLOUDINARY_CLOUD_NAME is not set.
 */
export function getOptimizedImageUrl(
  publicIdOrUrl: string,
  transformationsOrOptions: string | ImageOptimizeOptions = 'f_auto,q_auto'
): string {
  if (!publicIdOrUrl) return publicIdOrUrl;

  // Handle full Cloudinary URLs directly (preserve cloud name and version/public_id)
  if (publicIdOrUrl.includes('res.cloudinary.com') && publicIdOrUrl.includes('/image/upload/')) {
    const transformStr = buildTransformationString(transformationsOrOptions);
    const [prefix, rest] = publicIdOrUrl.split('/image/upload/');
    if (!prefix || !rest) return publicIdOrUrl;

    // Strip any existing transformation segment before v123456/ or folder/file
    const versionMatch = rest.match(/(?:^|.*?)(v\d+\/.+)$/);
    if (versionMatch) {
      return `${prefix}/image/upload/${transformStr}/${versionMatch[1]}`;
    }

    // Avoid duplicating if the exact transform is already applied
    if (rest.startsWith(`${transformStr}/`)) {
      return publicIdOrUrl;
    }

    return `${prefix}/image/upload/${transformStr}/${rest}`;
  }

  // Handle Unsplash URLs cleanly
  if (publicIdOrUrl.includes('images.unsplash.com') && typeof transformationsOrOptions !== 'string') {
    try {
      const parsed = new URL(publicIdOrUrl);
      if (transformationsOrOptions.width) {
        parsed.searchParams.set('w', String(transformationsOrOptions.width));
      }
      if (transformationsOrOptions.height) {
        parsed.searchParams.set('h', String(transformationsOrOptions.height));
      }
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('q', String(typeof transformationsOrOptions.quality === 'number' ? transformationsOrOptions.quality : 80));
      return parsed.toString();
    } catch {
      return publicIdOrUrl;
    }
  }

  // Non-Cloudinary full URLs or local asset paths
  if (
    publicIdOrUrl.startsWith('http') ||
    publicIdOrUrl.startsWith('/') ||
    publicIdOrUrl.startsWith('data:') ||
    publicIdOrUrl.startsWith('blob:')
  ) {
    return publicIdOrUrl;
  }

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  if (!cloudName) {
    return publicIdOrUrl;
  }

  const transformStr = buildTransformationString(transformationsOrOptions);
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformStr}/${publicIdOrUrl}`;
}

/**
 * Generate a responsive srcSet string for Cloudinary or Unsplash URLs.
 */
export function getResponsiveSrcSet(
  url: string,
  widths: number[] = [400, 800, 1200]
): string | undefined {
  if (!url) return undefined;
  const isCloudinary = url.includes('res.cloudinary.com') && url.includes('/image/upload/');
  const isUnsplash = url.includes('images.unsplash.com');

  if (!isCloudinary && !isUnsplash) {
    return undefined;
  }

  return widths
    .map((w) => `${getOptimizedImageUrl(url, { width: w, crop: 'limit', quality: 'auto', format: 'auto' })} ${w}w`)
    .join(', ');
}
