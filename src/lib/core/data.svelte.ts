import { on } from 'svelte/events';
import { STORAGE_KEYS, storage } from '../infra/storage';
import { areEnginesEqual, DEFAULT_SEARCH_ENGINES, sanitizeEngines } from '../search';
import { resolvePostSyncState, sanitizeGroups } from '../sync-state';
import type { GithubConfig, Group, NavData, SearchEngine, SyncStatus } from '../types';

class DataCore {
  groups = $state<Group[]>([]);
  engines = $state<SearchEngine[]>([]);
  config = $state<GithubConfig>({ owner: '', repo: '', token: '' });

  lastSha = $state('');
  isDirty = $state(false);
  #revision = 0;

  syncStatus = $state<SyncStatus>('idle');
  syncError = $state<string | undefined>(undefined);

  hasToken = $derived(!!this.config.token);
  hasCustomEngines = $derived(!areEnginesEqual(this.engines, DEFAULT_SEARCH_ENGINES));
  isReady = $derived(
    this.groups.length > 0 || (this.syncStatus !== 'checking' && this.syncStatus !== 'error')
  );

  get revision() {
    return this.#revision;
  }

  get hasLocalData() {
    return this.groups.length > 0 || this.hasCustomEngines;
  }

  constructor() {
    const initial = storage.data;
    this.groups = sanitizeGroups(initial.groups);
    this.engines = sanitizeEngines(initial.engines);
    this.config = storage.config;
    this.lastSha = storage.sha;
    this.isDirty = storage.dirty;

    $effect.root(() => {
      $effect(() => on(window, 'storage', this.#handleStorageEvent));
    });
  }

  #handleStorageEvent = (e: StorageEvent) => {
    if (e.key === STORAGE_KEYS.DATA) {
      const nextData = storage.data;
      this.groups = sanitizeGroups(nextData.groups);
      this.engines = sanitizeEngines(nextData.engines);
    }

    if (e.key === STORAGE_KEYS.CONFIG) {
      const nextConfig = storage.config;
      const repoChanged =
        nextConfig.owner !== this.config.owner || nextConfig.repo !== this.config.repo;
      this.config = nextConfig;
      if (!nextConfig.token) {
        this.lastSha = '';
        this.syncError = undefined;
        this.syncStatus = 'idle';
      } else if (repoChanged) {
        this.lastSha = '';
        this.syncError = undefined;
      }
    }

    let remoteUpdated = false;
    if (e.key === STORAGE_KEYS.SHA) {
      this.lastSha = storage.sha;
      if (this.lastSha) remoteUpdated = true;
    } else if (e.key === STORAGE_KEYS.DIRTY) {
      this.isDirty = storage.dirty;
      remoteUpdated = true;
    }

    if (
      remoteUpdated &&
      !this.isDirty &&
      (this.syncStatus === 'conflict' || this.syncStatus === 'error')
    ) {
      this.updateSyncState('success');
    }
  };

  toNavData(): NavData {
    const groups = $state.snapshot(this.groups);
    if (this.hasCustomEngines) {
      return { groups, engines: $state.snapshot(this.engines) };
    }
    return { groups };
  }

  #persistData() {
    storage.data = this.toNavData();
  }

  markDirty() {
    this.#revision++;
    this.#persistData();
    this.isDirty = true;
    storage.dirty = true;
  }

  appendGroups(newGroups: Group[]) {
    const cleaned = sanitizeGroups(newGroups);
    if (cleaned.length === 0) return;
    this.groups.push(...cleaned);
    this.markDirty();
  }

  setEngines(newEngines: SearchEngine[]) {
    this.engines = sanitizeEngines(newEngines);
    this.markDirty();
  }

  restoreData(newData: NavData) {
    this.groups = sanitizeGroups(newData.groups);
    this.engines = sanitizeEngines(newData.engines);
    this.markDirty();
  }

  updateConfig(newConfig: GithubConfig) {
    const repoChanged =
      newConfig.owner !== this.config.owner || newConfig.repo !== this.config.repo;
    this.config = newConfig;
    storage.config = newConfig;
    if (repoChanged) {
      this.lastSha = '';
      this.syncError = undefined;
      storage.sha = '';
    }
  }

  disconnect() {
    const emptyConfig: GithubConfig = { owner: '', repo: '', token: '' };
    this.config = emptyConfig;
    this.lastSha = '';
    this.isDirty = false;
    this.syncStatus = 'idle';
    this.syncError = undefined;
    storage.config = emptyConfig;
    storage.sha = '';
    storage.dirty = false;
  }

  updateSyncState(status: SyncStatus, error?: string) {
    this.syncStatus = status;
    this.syncError = error;
  }

  markSynced(sha: string, syncedRevision?: number) {
    if (sha) {
      this.lastSha = sha;
      storage.sha = sha;
    }

    const { clearDirty, nextStatus } = resolvePostSyncState(this.#revision, syncedRevision);
    if (clearDirty) {
      this.isDirty = false;
      storage.dirty = false;
    }
    this.updateSyncState(nextStatus);
  }

  replaceData(newData: NavData, newSha: string) {
    this.groups = sanitizeGroups(newData.groups);
    this.engines = sanitizeEngines(newData.engines);
    this.#persistData();
    this.markSynced(newSha);
  }
}

export const dataState = new DataCore();
