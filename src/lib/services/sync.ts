import { dataState } from '../core/data.svelte';
import { MESSAGES } from '../i18n';
import { GITHUB_ERRORS, GithubClient } from '../infra/github';
import { sanitizeEngines } from '../search';
import { reconcileRemoteSync, sanitizeGroups } from '../sync-state';
import type { RemoteFile } from '../types';

const PROFILE_PATH = 'profile.json';

const GITHUB_ERROR_MESSAGES: Record<string, string> = {
  [GITHUB_ERRORS.TOKEN_INVALID]: MESSAGES.ERRORS.TOKEN_INVALID,
  [GITHUB_ERRORS.FORBIDDEN]: MESSAGES.ERRORS.PERMISSION_DENIED,
  [GITHUB_ERRORS.NOT_FOUND]: MESSAGES.ERRORS.REPO_NOT_FOUND,
  [GITHUB_ERRORS.CONFLICT]: MESSAGES.ERRORS.CONFLICT,
  [GITHUB_ERRORS.VALIDATION_FAILED]: MESSAGES.ERRORS.VALIDATION_FAILED
};

class SyncService {
  #abortController: AbortController | null = null;

  get #client() {
    return new GithubClient(dataState.config);
  }

  #abort() {
    this.#abortController?.abort();
    this.#abortController = null;
  }

  #nextSignal(): AbortSignal {
    this.#abort();
    this.#abortController = new AbortController();
    return this.#abortController.signal;
  }

  #isAborted(e: unknown): boolean {
    return e instanceof DOMException && e.name === 'AbortError';
  }

  disconnect() {
    this.#abort();
    dataState.disconnect();
  }

  async init(): Promise<void> {
    if (!dataState.hasToken) {
      this.#abort();
      dataState.updateSyncState('idle');
      return;
    }

    const signal = this.#nextSignal();
    dataState.updateSyncState('checking');

    try {
      const remote = await this.#client.getFile(PROFILE_PATH, signal);

      if (!remote) {
        dataState.updateSyncState('success');
        if (dataState.hasLocalData && !dataState.isDirty) {
          dataState.markDirty();
        }
        return;
      }

      const isRemoteNewer = remote.sha !== dataState.lastSha;

      if (isRemoteNewer) {
        const remoteContent = GithubClient.parseContent(remote.content);
        const action = reconcileRemoteSync({
          localData: dataState.toNavData(),
          remoteData: {
            groups: sanitizeGroups(remoteContent.groups),
            engines: sanitizeEngines(remoteContent.engines)
          },
          isDirty: dataState.isDirty,
          lastSha: dataState.lastSha,
          hasLocalData: dataState.hasLocalData
        });

        if (action === 'conflict') {
          dataState.updateSyncState('conflict');
        } else if (action === 'adopt-sha') {
          dataState.markSynced(remote.sha);
        } else {
          dataState.replaceData(remoteContent, remote.sha);
        }
      } else {
        dataState.updateSyncState('success');
      }
    } catch (e: unknown) {
      if (this.#isAborted(e)) return;
      console.error('Init sync failed:', e);
      dataState.updateSyncState('error', this.#formatError(e));
    }
  }

  async push(): Promise<void> {
    if (!dataState.isDirty || !dataState.hasToken) return;

    const signal = this.#nextSignal();
    const snapshotRevision = dataState.revision;
    dataState.updateSyncState('syncing');

    try {
      const { sha } = await this.#client.updateFile(
        PROFILE_PATH,
        dataState.toNavData(),
        dataState.lastSha || undefined,
        signal
      );

      dataState.markSynced(sha, snapshotRevision);
    } catch (e: unknown) {
      if (this.#isAborted(e)) return;
      console.error('Push failed:', e);

      if (Error.isError(e) && e.message === GITHUB_ERRORS.CONFLICT) {
        await this.init();
      } else {
        dataState.updateSyncState('error', this.#formatError(e));
        throw e;
      }
    }
  }

  async forcePush(): Promise<void> {
    const signal = this.#nextSignal();
    const snapshotRevision = dataState.revision;
    dataState.updateSyncState('syncing');
    try {
      const remote = await this.#client.getFile(PROFILE_PATH, signal);
      const baseSha = remote ? remote.sha : undefined;

      const { sha } = await this.#client.updateFile(
        PROFILE_PATH,
        dataState.toNavData(),
        baseSha,
        signal
      );

      dataState.markSynced(sha, snapshotRevision);
    } catch (e: unknown) {
      if (this.#isAborted(e)) return;
      dataState.updateSyncState('error', this.#formatError(e));
      throw e;
    }
  }

  async resetToRemote(): Promise<void> {
    const signal = this.#nextSignal();
    dataState.updateSyncState('syncing');
    let remote: RemoteFile | null;
    try {
      remote = await this.#client.getFile(PROFILE_PATH, signal);
      if (remote) {
        dataState.replaceData(GithubClient.parseContent(remote.content), remote.sha);
        return;
      }
    } catch (e: unknown) {
      if (this.#isAborted(e)) return;
      dataState.updateSyncState('error', this.#formatError(e));
      throw e;
    }
    dataState.updateSyncState('idle');
    throw new Error(MESSAGES.TOAST.REMOTE_EMPTY);
  }

  async connectRepository(repoPath: string, token: string) {
    let parsed: { owner: string; repo: string };
    try {
      parsed = GithubClient.parseRepoPath(repoPath);
    } catch {
      throw new Error(MESSAGES.TOAST.CONFIG_FORMAT_ERROR);
    }

    const signal = this.#nextSignal();
    const candidateConfig = {
      owner: parsed.owner,
      repo: parsed.repo,
      token
    };

    try {
      await new GithubClient(candidateConfig).verifyRepository(signal);
    } catch (e: unknown) {
      if (this.#isAborted(e)) return;
      throw new Error(this.#formatError(e));
    }

    dataState.updateConfig(candidateConfig);
    await this.init();
  }

  #formatError(e: unknown): string {
    return (Error.isError(e) && GITHUB_ERROR_MESSAGES[e.message]) || MESSAGES.ERRORS.UNKNOWN;
  }
}

export const sync = new SyncService();
