import type { GithubConfig, NavData, RemoteFile } from '../types.ts';

const API_BASE = 'https://api.github.com/repos';
const COMMIT_MSG = 'update profile via Kilonova';

export const GITHUB_ERRORS = {
  TOKEN_INVALID: 'TOKEN_INVALID',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  INVALID_REPO_FORMAT: 'INVALID_REPO_FORMAT'
} as const;

const STATUS_ERRORS: Record<number, string> = {
  401: GITHUB_ERRORS.TOKEN_INVALID,
  403: GITHUB_ERRORS.FORBIDDEN,
  404: GITHUB_ERRORS.NOT_FOUND,
  409: GITHUB_ERRORS.CONFLICT,
  422: GITHUB_ERRORS.VALIDATION_FAILED
};

export class GithubClient {
  #config: GithubConfig;

  constructor(config: GithubConfig) {
    this.#config = config;
  }

  static parseRepoPath(path: string): { owner: string; repo: string } {
    const parts = path.split('/').map((s) => s.trim());
    const validSegment = /^(?!\.{1,2}$)[a-zA-Z0-9._-]+$/;
    if (parts.length !== 2 || !validSegment.test(parts[0]) || !validSegment.test(parts[1])) {
      throw new Error(GITHUB_ERRORS.INVALID_REPO_FORMAT);
    }
    return { owner: parts[0], repo: parts[1] };
  }

  get #headers() {
    return {
      Authorization: `Bearer ${this.#config.token}`,
      Accept: 'application/vnd.github.v3+json',
      'Content-Type': 'application/json'
    };
  }

  async #request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}/${this.#config.owner}/${this.#config.repo}${endpoint}`;
    const res = await fetch(url, { cache: 'no-cache', ...options, headers: this.#headers });

    const mappedError = STATUS_ERRORS[res.status];
    if (mappedError) throw new Error(mappedError);
    if (!res.ok) throw new Error(`HTTP_ERROR_${res.status}`);

    return res.json() as Promise<T>;
  }

  async verifyRepository(signal?: AbortSignal): Promise<void> {
    await this.#request('', { signal });
  }

  async getFile(path: string, signal?: AbortSignal): Promise<RemoteFile | null> {
    try {
      return await this.#request<RemoteFile>(`/contents/${path}`, { signal });
    } catch (e: unknown) {
      if (Error.isError(e) && e.message === GITHUB_ERRORS.NOT_FOUND) return null;
      throw e;
    }
  }

  async updateFile(
    path: string,
    content: NavData,
    sha?: string,
    signal?: AbortSignal
  ): Promise<{ sha: string }> {
    const jsonStr = JSON.stringify(content, null, 2);
    const base64Content = new TextEncoder().encode(jsonStr).toBase64();

    const res = await this.#request<{ content: { sha: string } }>(`/contents/${path}`, {
      method: 'PUT',
      body: JSON.stringify({ message: COMMIT_MSG, content: base64Content, sha }),
      signal
    });

    return res.content;
  }

  static parseContent(base64: string): NavData {
    try {
      const bytes = Uint8Array.fromBase64(base64, { lastChunkHandling: 'loose' });
      const decoder = new TextDecoder();
      const parsed: unknown = JSON.parse(decoder.decode(bytes));
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('PARSE_ERROR');
      }
      return parsed as NavData;
    } catch {
      throw new Error('PARSE_ERROR');
    }
  }
}
