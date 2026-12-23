// Local image persistence (research §6, revised for web/PWA support). Picker/camera
// URIs point at OS cache or a browser blob URL, either of which can be evicted; on
// native we copy into the app's document directory (SDK 56 File/Directory/Paths
// API), on web there's no real filesystem so we inline the image as a data URL,
// which is self-contained and survives in AsyncStorage across reloads.

import { Platform } from 'react-native';

import { uuid } from '@/lib/id';

/** The app's persistent images directory, created on first use (native only). */
function imagesDir() {
  // Lazy require: expo-file-system's native Directory/Paths classes throw if
  // touched on web, so this path must never be evaluated there.
  const { Directory, Paths } = require('expo-file-system');
  const dir = new Directory(Paths.document, 'images');
  if (!dir.exists) dir.create();
  return dir;
}

/** Copy a picked/captured image into permanent storage; return its persisted URI. */
export async function persistImage(sourceUri: string): Promise<string> {
  if (Platform.OS === 'web') return shrinkToDataUrl(sourceUri);

  const { File } = require('expo-file-system');
  const dir = imagesDir();
  const ext = sourceUri.split('.').pop()?.split('?')[0] || 'jpg';
  const dest = new File(dir, `${uuid()}.${ext}`);
  await new File(sourceUri).copy(dest);
  return dest.uri;
}

/** Best-effort delete of a previously persisted image. Never throws. No-op on web. */
export async function deleteImage(uri?: string): Promise<void> {
  if (!uri || Platform.OS === 'web' || !uri.includes('/images/')) return;
  try {
    const { File } = require('expo-file-system');
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Best-effort cleanup — a missing file is not an error worth surfacing.
  }
}

const MAX_WEB_EDGE = 1600;

/**
 * Browser storage holds about 5 MB for the whole app, and a full-size phone photo is
 * 3 MB or more, so photos are scaled down first. 1600px keeps receipt text readable.
 */
async function shrinkToDataUrl(uri: string): Promise<string> {
  try {
    const image = document.createElement('img');
    image.src = uri;
    await image.decode();
    const scale = Math.min(1, MAX_WEB_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) return uriToDataUrl(uri);
    // JPEG has no transparency; without this, transparent areas turn black.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.7);
  } catch {
    // The browser can't decode this format: keep the original rather than lose it.
    return uriToDataUrl(uri);
  }
}

function uriToDataUrl(uri: string): Promise<string> {
  return fetch(uri)
    .then((res) => res.blob())
    .then(
      (blob) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        })
    );
}
