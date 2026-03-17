import { Request } from 'express';

/**
 * Normalizes a URL to be absolute.
 * If the URL is relative (starts with /uploads), it prepends the current host.
 * If it's already absolute (starts with http), it returns it as is.
 */
export const normalizeUrl = (url: string | null | undefined, req: Request): string => {
  if (!url) return '';
  
  if (url.startsWith('http')) {
    return url;
  }
  
  // If it's a relative path starting with /uploads, return it as is.
  // The browser will resolve it correctly relative to the current origin.
  if (url.startsWith('/uploads')) {
    return url;
  }

  // If it's a relative path starting with uploads/, add a leading slash
  if (url.startsWith('uploads/')) {
    return '/' + url;
  }
  
  return url;
};

/**
 * Normalizes an array of URLs.
 */
export const normalizeUrls = (urls: any, req: Request): string[] => {
  if (!urls) return [];
  
  let urlArray: string[] = [];
  if (typeof urls === 'string') {
    // Try JSON parse
    try {
      const parsed = JSON.parse(urls);
      urlArray = Array.isArray(parsed) ? parsed : [urls];
    } catch (e) {
      // Try Postgres array format: {"url1","url2"}
      if (urls.startsWith('{') && urls.endsWith('}')) {
        urlArray = urls.slice(1, -1).split(',').map(s => s.trim().replace(/^"|"$/g, ''));
      } else if (urls.includes(',')) {
        // Try comma separated
        urlArray = urls.split(',').map(s => s.trim());
      } else if (urls.trim() !== '') {
        // Single URL string
        urlArray = [urls.trim()];
      }
    }
  } else if (Array.isArray(urls)) {
    urlArray = urls;
  }
  
  return urlArray
    .filter(url => typeof url === 'string' && url.trim() !== '')
    .map(url => normalizeUrl(url, req));
};
