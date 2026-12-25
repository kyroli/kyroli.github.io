import { areEnginesEqual, DEFAULT_SEARCH_ENGINES, sanitizeEngines } from './search.ts';
import type { Group, NavData, Site, SyncStatus } from './types.ts';
import { isValidHttpUrl } from './url.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function sanitizeGroups(groups: unknown): Group[] {
  if (!Array.isArray(groups)) return [];

  const cleaned: Group[] = [];
  for (const group of groups) {
    if (!isRecord(group)) continue;

    const sites: Site[] = [];
    if (Array.isArray(group.sites)) {
      for (const site of group.sites) {
        if (!isRecord(site) || typeof site.name !== 'string' || typeof site.url !== 'string') {
          continue;
        }
        const url = site.url.trim();
        if (!isValidHttpUrl(url)) continue;
        sites.push({
          id: typeof site.id === 'string' && site.id.trim() ? site.id : crypto.randomUUID(),
          name: site.name.trim(),
          url
        });
      }
    }

    cleaned.push({
      id: typeof group.id === 'string' && group.id.trim() ? group.id : crypto.randomUUID(),
      name: typeof group.name === 'string' && group.name.trim() ? group.name.trim() : 'Untitled',
      sites
    });
  }

  return cleaned;
}

export function resolvePostSyncState(
  currentRevision: number,
  syncedRevision?: number
): { clearDirty: boolean; nextStatus: SyncStatus } {
  if (syncedRevision === undefined || syncedRevision === currentRevision) {
    return { clearDirty: true, nextStatus: 'success' };
  }
  return { clearDirty: false, nextStatus: 'idle' };
}

export function normalizeNavDataForCompare(data: NavData): string {
  const normalizedGroups = data.groups.map((g) => ({
    id: g.id,
    name: g.name,
    sites: g.sites.map((s) => ({ id: s.id, name: s.name, url: s.url }))
  }));
  const cleanedEngines = sanitizeEngines(data.engines);
  const normalizedEngines = areEnginesEqual(cleanedEngines, DEFAULT_SEARCH_ENGINES)
    ? undefined
    : cleanedEngines.map((e) => ({ id: e.id, name: e.name, url: e.url }));
  return JSON.stringify(
    normalizedEngines
      ? { groups: normalizedGroups, engines: normalizedEngines }
      : { groups: normalizedGroups }
  );
}

export function reconcileRemoteSync(input: {
  localData: NavData;
  remoteData: NavData;
  isDirty: boolean;
  lastSha: string;
  hasLocalData: boolean;
}): 'pull' | 'adopt-sha' | 'conflict' {
  const { localData, remoteData, isDirty, lastSha, hasLocalData } = input;
  const isUnlinkedLocal = lastSha === '' && hasLocalData;

  if (isUnlinkedLocal) {
    return normalizeNavDataForCompare(localData) === normalizeNavDataForCompare(remoteData)
      ? 'adopt-sha'
      : 'conflict';
  }

  const isFreshInstall = lastSha === '' && !hasLocalData;
  if (isDirty && !isFreshInstall) {
    return 'conflict';
  }

  return 'pull';
}
