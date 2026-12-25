import { parseBookmarkHtml } from '../bookmarks';
import { dataState } from '../core/data.svelte';
import { MESSAGES } from '../i18n';
import { cloneDefaultEngines, resolveEngineSampleUrl } from '../search';
import type { NavData } from '../types';
import { isValidHttpUrl, normalizeHttpUrl } from '../url';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

function assertHttpUrl(url: string) {
  if (!URL.canParse(url)) throw new Error(MESSAGES.TOAST.SITE_URL_ERROR);
  if (!isValidHttpUrl(url)) throw new Error(MESSAGES.TOAST.SITE_PROTOCOL_ERROR);
}

class DataManager {
  addGroup(name: string) {
    if (!name.trim()) throw new Error(MESSAGES.TOAST.GROUP_NAME_REQUIRED);

    dataState.groups.push({
      id: crypto.randomUUID(),
      name: name.trim(),
      sites: []
    });
    dataState.markDirty();
  }

  renameGroup(groupId: string, newName: string) {
    if (!newName.trim()) throw new Error(MESSAGES.TOAST.GROUP_NAME_REQUIRED);

    const group = dataState.groups.find((g) => g.id === groupId);
    if (group) {
      group.name = newName.trim();
      dataState.markDirty();
    }
  }

  deleteGroup(groupId: string) {
    const index = dataState.groups.findIndex((g) => g.id === groupId);
    if (index !== -1) {
      dataState.groups.splice(index, 1);
      dataState.markDirty();
    }
  }

  moveGroup(sourceId: string, targetIndex: number) {
    const srcIdx = dataState.groups.findIndex((g) => g.id === sourceId);
    if (srcIdx === -1 || srcIdx === targetIndex) return;

    const [group] = dataState.groups.splice(srcIdx, 1);
    dataState.groups.splice(clamp(targetIndex, 0, dataState.groups.length), 0, group);
    dataState.markDirty();
  }

  moveSite(sourceId: string, targetGroupId: string, targetIndex: number) {
    const targetGroup = dataState.groups.find((g) => g.id === targetGroupId);
    if (!targetGroup) return;

    for (const group of dataState.groups) {
      const srcIdx = group.sites.findIndex((s) => s.id === sourceId);
      if (srcIdx !== -1) {
        if (group.id === targetGroupId && srcIdx === targetIndex) return;
        const [site] = group.sites.splice(srcIdx, 1);
        targetGroup.sites.splice(clamp(targetIndex, 0, targetGroup.sites.length), 0, site);
        dataState.markDirty();
        return;
      }
    }
  }

  saveSite(groupId: string, siteData: { id?: string; name: string; url: string }) {
    const cleanName = siteData.name.trim();
    const cleanUrl = normalizeHttpUrl(siteData.url);
    if (!cleanName || !cleanUrl) throw new Error(MESSAGES.TOAST.SITE_INFO_REQUIRED);

    assertHttpUrl(cleanUrl);

    const group = dataState.groups.find((g) => g.id === groupId);
    if (!group) throw new Error(MESSAGES.TOAST.GROUP_NOT_FOUND);

    if (siteData.id) {
      const siteIndex = group.sites.findIndex((s) => s.id === siteData.id);
      if (siteIndex !== -1) {
        const site = group.sites[siteIndex];
        site.name = cleanName;
        site.url = cleanUrl;
        dataState.markDirty();
      }
    } else {
      group.sites.push({
        id: crypto.randomUUID(),
        name: cleanName,
        url: cleanUrl
      });
      dataState.markDirty();
    }
  }

  deleteSite(groupId: string, siteId: string) {
    const group = dataState.groups.find((g) => g.id === groupId);
    if (group) {
      const idx = group.sites.findIndex((s) => s.id === siteId);
      if (idx !== -1) {
        group.sites.splice(idx, 1);
        dataState.markDirty();
      }
    }
  }

  saveEngine(engineData: { id?: string; name: string; url: string }) {
    const cleanName = engineData.name.trim();
    const cleanUrl = normalizeHttpUrl(engineData.url);
    if (!cleanName || !cleanUrl) throw new Error(MESSAGES.TOAST.ENGINE_INFO_REQUIRED);

    assertHttpUrl(resolveEngineSampleUrl(cleanUrl));

    if (engineData.id) {
      const target = dataState.engines.find((e) => e.id === engineData.id);
      if (target) {
        target.name = cleanName;
        target.url = cleanUrl;
        dataState.markDirty();
      }
    } else {
      dataState.engines.push({
        id: crypto.randomUUID(),
        name: cleanName,
        url: cleanUrl
      });
      dataState.markDirty();
    }
  }

  deleteEngine(engineId: string) {
    if (dataState.engines.length <= 1) return;
    const idx = dataState.engines.findIndex((e) => e.id === engineId);
    if (idx !== -1) {
      dataState.engines.splice(idx, 1);
      dataState.markDirty();
    }
  }

  moveEngine(engineId: string, delta: -1 | 1) {
    const idx = dataState.engines.findIndex((e) => e.id === engineId);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= dataState.engines.length) return;
    const [engine] = dataState.engines.splice(idx, 1);
    dataState.engines.splice(targetIdx, 0, engine);
    dataState.markDirty();
  }

  resetEngines() {
    dataState.setEngines(cloneDefaultEngines());
  }

  exportData(): void {
    const blob = new Blob([JSON.stringify(dataState.toNavData(), null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nav-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async prepareImport(file: File) {
    const rawText = (await file.text()).trim();
    const isHtml = /\.html?$/i.test(file.name) || rawText.startsWith('<');

    if (isHtml) {
      const groups = parseBookmarkHtml(rawText, MESSAGES.UI.IMPORTED_BOOKMARKS);
      if (groups.length === 0) {
        throw new Error(MESSAGES.TOAST.NO_VALID_BOOKMARKS);
      }
      return {
        kind: 'html' as const,
        groupCount: groups.length,
        siteCount: groups.reduce((sum, g) => sum + g.sites.length, 0),
        apply: () => dataState.appendGroups(groups)
      };
    }

    let json: unknown;
    try {
      json = JSON.parse(rawText);
    } catch {
      throw new Error(MESSAGES.TOAST.IMPORT_FAIL_FORMAT);
    }
    if (!json || typeof json !== 'object' || !('groups' in json) || !Array.isArray(json.groups)) {
      throw new Error(MESSAGES.TOAST.INVALID_BACKUP);
    }
    return {
      kind: 'json' as const,
      apply: () => dataState.restoreData(json as NavData)
    };
  }
}

export const manager = new DataManager();
