/**
 * Utilities for parsing and validating Facebook Live & YouTube Live stream URLs
 */

export type StreamPlatform = 'facebook' | 'youtube' | 'unknown';

export interface ParsedStreamInfo {
  isValid: boolean;
  platform: StreamPlatform;
  originalUrl: string;
  embedUrl: string;
}

function normalizeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractYouTubeVideoId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id || null;
  }

  if (host === 'youtube.com' || host === 'm.youtube.com') {
    if (url.pathname === '/watch') {
      return url.searchParams.get('v');
    }
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && (parts[0] === 'live' || parts[0] === 'embed' || parts[0] === 'shorts')) {
      return parts[1];
    }
  }

  return null;
}

function isFacebookHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  return (
    host === 'facebook.com' ||
    host === 'm.facebook.com' ||
    host === 'web.facebook.com' ||
    host === 'fb.watch' ||
    host === 'fb.com'
  );
}

export function parseLiveStreamUrl(rawUrl?: string): ParsedStreamInfo {
  if (!rawUrl || !rawUrl.trim()) {
    return {
      isValid: false,
      platform: 'unknown',
      originalUrl: '',
      embedUrl: '',
    };
  }

  const normalized = normalizeHttpUrl(rawUrl);
  if (!normalized) {
    return {
      isValid: false,
      platform: 'unknown',
      originalUrl: '',
      embedUrl: '',
    };
  }

  try {
    const parsedUrl = new URL(normalized);

    // 1. Check YouTube
    const ytId = extractYouTubeVideoId(parsedUrl);
    if (ytId) {
      return {
        isValid: true,
        platform: 'youtube',
        originalUrl: normalized,
        embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(ytId)}?rel=0&playsinline=1`,
      };
    }

    // 2. Check Facebook Live / Video / Watch / Reel
    if (isFacebookHost(parsedUrl.hostname)) {
      return {
        isValid: true,
        platform: 'facebook',
        originalUrl: normalized,
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
          normalized
        )}&show_text=false&t=0`,
      };
    }

    return {
      isValid: false,
      platform: 'unknown',
      originalUrl: normalized,
      embedUrl: '',
    };
  } catch {
    return {
      isValid: false,
      platform: 'unknown',
      originalUrl: '',
      embedUrl: '',
    };
  }
}
