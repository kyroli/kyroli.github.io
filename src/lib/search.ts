import type { Group, SearchEngine, Site } from './types.ts';
import { isValidHttpUrl, normalizeHttpUrl } from './url.ts';

export const DEFAULT_ENGINE_ID = 'bing';

export const DEFAULT_SEARCH_ENGINES: readonly SearchEngine[] = [
  {
    id: 'bing',
    name: 'Bing',
    url: 'https://www.bing.com/search?q='
  },
  {
    id: 'google',
    name: 'Google',
    url: 'https://www.google.com/search?q='
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    url: 'https://duckduckgo.com/?q='
  },
  {
    id: 'yandex',
    name: 'Yandex',
    url: 'https://yandex.com/search/?text='
  }
];

const ENGINE_PLACEHOLDER_RE = /%s|\{query\}/gi;

export function resolveEngineSampleUrl(template: string): string {
  const replaced = template.trim().replace(ENGINE_PLACEHOLDER_RE, 'example');
  return normalizeHttpUrl(replaced);
}

export function isValidEngineUrl(rawUrl: string): boolean {
  return isValidHttpUrl(resolveEngineSampleUrl(rawUrl));
}

export function buildSearchUrl(template: string, query: string): string {
  const normalized = normalizeHttpUrl(template);
  const encoded = encodeURIComponent(query);
  let replaced = false;
  const result = normalized.replace(ENGINE_PLACEHOLDER_RE, () => {
    replaced = true;
    return encoded;
  });
  return replaced ? result : `${normalized}${encoded}`;
}

export function cloneDefaultEngines(): SearchEngine[] {
  return DEFAULT_SEARCH_ENGINES.map((engine) => ({ ...engine }));
}

export function sanitizeEngines(engines: unknown): SearchEngine[] {
  if (!Array.isArray(engines)) return cloneDefaultEngines();

  const seenIds = new Set<string>();
  const cleaned: SearchEngine[] = [];

  for (const item of engines) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    if (typeof raw.name !== 'string' || typeof raw.url !== 'string') continue;

    const name = raw.name.trim();
    const url = normalizeHttpUrl(raw.url);
    if (!name || !isValidEngineUrl(url)) continue;

    const candidateId = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : '';
    const id = candidateId && !seenIds.has(candidateId) ? candidateId : crypto.randomUUID();
    seenIds.add(id);
    cleaned.push({ id, name, url });
  }

  return cleaned.length > 0 ? cleaned : cloneDefaultEngines();
}

export function areEnginesEqual(a: readonly SearchEngine[], b: readonly SearchEngine[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].id !== b[i].id || a[i].name !== b[i].name || a[i].url !== b[i].url) {
      return false;
    }
  }
  return true;
}

export interface SiteSearchMatch {
  site: Site;
  groupName: string;
  hostname: string;
  score: number;
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

export function tokenizeQuery(rawQuery: string): string[] {
  const parts = rawQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return [...new Set(parts)];
}

function hasWordBoundaryMatch(text: string, token: string): boolean {
  let idx = text.indexOf(token);
  while (idx !== -1) {
    if (idx === 0 || /[\s\-_/.]/.test(text[idx - 1])) return true;
    idx = text.indexOf(token, idx + 1);
  }
  return false;
}

function scoreToken(
  token: string,
  nameLower: string,
  hostLower: string,
  pathLower: string,
  groupLower: string
): number {
  if (nameLower.startsWith(token)) return 60;
  if (hasWordBoundaryMatch(nameLower, token)) return 45;
  if (nameLower.includes(token)) return 30;
  if (hostLower.startsWith(token)) return 25;
  if (hostLower.includes(token)) return 18;
  if (pathLower.includes(token)) return 10;
  if (groupLower.includes(token)) return 8;
  return 0;
}

function scoreSite(
  site: Site,
  groupName: string,
  groupLower: string,
  tokens: readonly string[],
  fullQuery: string
): SiteSearchMatch | null {
  const nameLower = site.name.toLowerCase();
  const parsed = new URL(site.url);
  const hostname = parsed.hostname.replace(/^www\./, '');
  const pathLower = `${parsed.pathname}${parsed.search}`.toLowerCase();

  let score = 0;
  for (const token of tokens) {
    const tokenScore = scoreToken(token, nameLower, hostname, pathLower, groupLower);
    if (tokenScore === 0) return null;
    score += tokenScore;
  }

  if (nameLower === fullQuery) {
    score += 200;
  } else if (nameLower.startsWith(fullQuery)) {
    score += 120;
  } else if (hasWordBoundaryMatch(nameLower, fullQuery)) {
    score += 80;
  }

  return { site, groupName, hostname, score };
}

export function searchSites(
  groups: readonly Group[],
  rawQuery: string,
  limit = 6
): SiteSearchMatch[] {
  const tokens = tokenizeQuery(rawQuery);
  if (tokens.length === 0) return [];

  const fullQuery = rawQuery.trim().toLowerCase();
  const matches: SiteSearchMatch[] = [];

  for (const group of groups) {
    const groupLower = group.name.toLowerCase();
    for (const site of group.sites) {
      const match = scoreSite(site, group.name, groupLower, tokens, fullQuery);
      if (match) matches.push(match);
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, limit);
}

export function getHighlightSegments(text: string, tokens: readonly string[]): HighlightSegment[] {
  if (!text || tokens.length === 0) return [{ text, match: false }];

  const ordered = [...new Set(tokens.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (ordered.length === 0) return [{ text, match: false }];

  const pattern = new RegExp(ordered.map((token) => RegExp.escape(token)).join('|'), 'gi');
  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const hit of text.matchAll(pattern)) {
    const start = hit.index;
    const matched = hit[0];
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), match: false });
    }
    segments.push({ text: matched, match: true });
    cursor = start + matched.length;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), match: false });
  }

  return segments;
}
