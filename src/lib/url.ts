const HAS_SCHEME = /^[a-z][a-z\d+\-.]*:/i;
const IS_HOST_PORT = /^(?:localhost|[a-z\d-]+(?:\.[a-z\d-]+)+):\d+(?:[/?#]|$)/i;
const PRIVATE_HOST_SUFFIX =
  /\.(?:local|lan|internal|localhost|arpa|localdomain|intranet|corp|home|test|example|invalid|onion)$/i;

export function normalizeHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (HAS_SCHEME.test(trimmed) && !IS_HOST_PORT.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function isValidHttpUrl(rawUrl: string): boolean {
  if (!URL.canParse(rawUrl)) return false;
  const { protocol } = new URL(rawUrl);
  return protocol === 'http:' || protocol === 'https:';
}

export function getDomain(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '');
}

export function getPublicHostname(url: string): string | null {
  if (!isValidHttpUrl(url)) return null;
  const { hostname } = new URL(url);
  if (!/\.[a-z]{2,}$/i.test(hostname) || PRIVATE_HOST_SUFFIX.test(hostname)) return null;
  return hostname;
}
