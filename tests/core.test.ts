/// <reference types="node" />

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { type BookmarkNodeLike, extractGroupsFromBookmarkRoot } from '../src/lib/bookmarks.ts';
import { GITHUB_ERRORS, GithubClient } from '../src/lib/infra/github.ts';
import {
  buildSearchUrl,
  DEFAULT_SEARCH_ENGINES,
  getHighlightSegments,
  isValidEngineUrl,
  sanitizeEngines,
  searchSites,
  tokenizeQuery
} from '../src/lib/search.ts';
import {
  reconcileRemoteSync,
  resolvePostSyncState,
  sanitizeGroups
} from '../src/lib/sync-state.ts';
import { isValidHttpUrl, normalizeHttpUrl } from '../src/lib/url.ts';

function node(
  tagName: string,
  children: BookmarkNodeLike[] = [],
  text: string | null = null,
  href: string | null = null
): BookmarkNodeLike {
  return {
    tagName,
    textContent: text,
    children,
    getAttribute: (name) => (name.toLowerCase() === 'href' ? href : null)
  };
}

describe('security & sanitization', () => {
  it('normalizes bare domains without corrupting non-http schemes and blocks unsafe URLs', () => {
    assert.equal(normalizeHttpUrl('  github.com/nypasu  '), 'https://github.com/nypasu');
    assert.equal(normalizeHttpUrl('localhost:3000'), 'https://localhost:3000');
    assert.equal(normalizeHttpUrl('javascript:123'), 'javascript:123');
    assert.equal(normalizeHttpUrl('mailto:user@example.com'), 'mailto:user@example.com');

    assert.equal(isValidHttpUrl('https://github.com'), true);
    assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
    assert.equal(isValidHttpUrl('data:text/html,<h1>x</h1>'), false);
    assert.equal(isValidHttpUrl('chrome://settings'), false);
  });

  it('rejects malformed or traversal GitHub repo paths', () => {
    assert.deepEqual(GithubClient.parseRepoPath(' nypasu / nav.data '), {
      owner: 'nypasu',
      repo: 'nav.data'
    });
    for (const bad of ['', 'nypasu', 'a/b/c', '../repo', 'owner/..', 'owner/repo name']) {
      assert.throws(() => GithubClient.parseRepoPath(bad), {
        message: GITHUB_ERRORS.INVALID_REPO_FORMAT
      });
    }
  });

  it('strips unsafe URLs from groups and engines', () => {
    const groups = sanitizeGroups([
      {
        id: 'g1',
        name: ' Dev ',
        sites: [
          { id: 's1', name: ' GitHub ', url: ' https://github.com ' },
          { id: 's2', name: 'XSS', url: 'javascript:alert(1)' }
        ]
      }
    ]);
    assert.deepEqual(groups[0].sites, [{ id: 's1', name: 'GitHub', url: 'https://github.com' }]);

    const engines = sanitizeEngines([
      { id: 'gh', name: 'GitHub', url: 'github.com/search?q=%s' },
      { id: 'bad', name: 'Bad', url: 'javascript:alert(1)' }
    ]);
    assert.equal(engines.length, 1);
    assert.equal(engines[0].url, 'https://github.com/search?q=%s');
    assert.deepEqual(sanitizeEngines([]), [...DEFAULT_SEARCH_ENGINES]);
  });
});

describe('sync state reconciliation', () => {
  it('preserves dirty state on concurrent edits and reconciles reconnects accurately', () => {
    assert.deepEqual(resolvePostSyncState(3, 3), { clearDirty: true, nextStatus: 'success' });
    assert.deepEqual(resolvePostSyncState(4, 3), { clearDirty: false, nextStatus: 'idle' });

    const local = {
      groups: [
        { id: 'g1', name: 'Dev', sites: [{ id: 's1', name: 'GH', url: 'https://github.com' }] }
      ]
    };
    const other = { groups: [{ id: 'g1', name: 'Other', sites: [] }] };

    assert.equal(
      reconcileRemoteSync({
        localData: local,
        remoteData: structuredClone(local),
        isDirty: false,
        lastSha: '',
        hasLocalData: true
      }),
      'adopt-sha'
    );
    assert.equal(
      reconcileRemoteSync({
        localData: local,
        remoteData: other,
        isDirty: false,
        lastSha: '',
        hasLocalData: true
      }),
      'conflict'
    );
    assert.equal(
      reconcileRemoteSync({
        localData: { groups: [] },
        remoteData: local,
        isDirty: false,
        lastSha: '',
        hasLocalData: false
      }),
      'pull'
    );
  });
});

describe('search & bookmark import', () => {
  it('builds safe search URLs, ranks exact matches first, and escapes regex highlights', () => {
    assert.equal(isValidEngineUrl('javascript:alert(%s)'), false);
    assert.equal(
      buildSearchUrl('https://example.com/{query}?r={query}', '$&'),
      'https://example.com/%24%26?r=%24%26'
    );
    assert.equal(
      buildSearchUrl('https://www.bing.com/search?q=', 'a b'),
      'https://www.bing.com/search?q=a%20b'
    );

    const groups = [
      {
        id: 'g1',
        name: 'Notes',
        sites: [{ id: 'n1', name: 'My Git Note', url: 'https://notes.example.com' }]
      },
      {
        id: 'g2',
        name: 'Dev',
        sites: [
          { id: 'gh', name: 'GitHub', url: 'https://github.com' },
          { id: 'git', name: 'Git', url: 'https://git-scm.com' }
        ]
      }
    ];
    assert.deepEqual(
      searchSites(groups, 'git').map((m) => m.site.id),
      ['git', 'gh', 'n1']
    );
    assert.deepEqual(getHighlightSegments('C++ [dev]', tokenizeQuery('c++ [dev]')), [
      { text: 'C++', match: true },
      { text: ' ', match: false },
      { text: '[dev]', match: true }
    ]);
  });

  it('extracts nested and sibling <DL> bookmark folders while filtering unsafe links', () => {
    const nested = node('DL', [
      node('DT', [
        node('H3', [], 'Bookmarks bar'),
        node('DL', [
          node('DT', [
            node('H3', [], 'Dev'),
            node('DL', [
              node('DT', [node('A', [], 'GitHub', 'https://github.com')]),
              node('DT', [node('A', [], 'XSS', 'javascript:alert(1)')])
            ])
          ])
        ])
      ])
    ]);
    const sibling = node('DL', [
      node('DT', [node('H3', [], '书签栏')]),
      node('DL', [
        node('DT', [node('H3', [], '工具')]),
        node('DL', [node('DT', [node('A', [], '', 'https://www.svelte.dev')])])
      ])
    ]);

    assert.deepEqual(
      extractGroupsFromBookmarkRoot(nested, 'Imported').map((g) => [
        g.name,
        g.sites.map((s) => s.name)
      ]),
      [['Dev', ['GitHub']]]
    );
    assert.deepEqual(
      extractGroupsFromBookmarkRoot(sibling, '导入').map((g) => [
        g.name,
        g.sites.map((s) => s.name)
      ]),
      [['工具', ['svelte.dev']]]
    );
  });
});
