import type { Response } from 'express';
import type { IncomingHttpHeaders } from 'node:http';

export const READ_CACHE_CONTROL = {
  public: 'public, max-age=30, must-revalidate',
  revalidateInBackground: 'public, max-age=30, stale-while-revalidate=30',
  private: 'private, no-store',
} as const;

export function setReadCacheControl(
  response: Response,
  headers: IncomingHttpHeaders,
  cacheControl: string = READ_CACHE_CONTROL.public,
): void {
  response.vary('Origin, Authorization, Cookie');
  const hasCredentials =
    headers.authorization !== undefined ||
    headers.cookie !== undefined ||
    response.hasHeader('Set-Cookie');
  response.setHeader(
    'Cache-Control',
    hasCredentials ? READ_CACHE_CONTROL.private : cacheControl,
  );
}
