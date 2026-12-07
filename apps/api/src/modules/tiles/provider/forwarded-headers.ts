import { IncomingHttpHeaders } from 'node:http';

const excludedHeaders = new Set([
  'authorization',
  'connection',
  'content-length',
  'cookie',
  'cookie2',
  'expect',
  'host',
  'if-match',
  'if-modified-since',
  'if-none-match',
  'if-range',
  'if-unmodified-since',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'range',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'accept-encoding',
  'forwarded',
  'x-api-key',
  'x-auth-token',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-port',
  'x-forwarded-proto',
  'x-real-ip',
]);
const sensitiveHeaderName =
  /(?:^|[-_])(?:api[-_]?key|auth|authorization|credential|password|secret|token)(?:$|[-_])/i;

export function getForwardedHeaders(
  requestHeaders: IncomingHttpHeaders = {},
): Record<string, string> {
  const connectionHeaders = new Set(
    (requestHeaders.connection ?? '')
      .split(',')
      .map((header) => header.trim().toLowerCase())
      .filter(Boolean),
  );
  const forwardedHeaders: Record<string, string> = {};

  for (const [name, value] of Object.entries(requestHeaders)) {
    const normalizedName = name.toLowerCase();
    if (
      value === undefined ||
      excludedHeaders.has(normalizedName) ||
      sensitiveHeaderName.test(normalizedName) ||
      connectionHeaders.has(normalizedName)
    ) {
      continue;
    }
    forwardedHeaders[normalizedName] = Array.isArray(value)
      ? value.join(', ')
      : value;
  }

  return forwardedHeaders;
}
