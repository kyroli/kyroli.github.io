import type { Group, Site } from './types.ts';
import { getDomain, isValidHttpUrl } from './url.ts';

export interface BookmarkNodeLike {
  tagName: string;
  textContent: string | null;
  children: ArrayLike<BookmarkNodeLike>;
  getAttribute(name: string): string | null;
}

const IGNORED_ROOT_FOLDERS = new Set([
  'bookmarks',
  'bookmarks bar',
  'bookmarks toolbar',
  'bookmarks menu',
  'other bookmarks',
  'favorites',
  'favorites bar',
  'mobile bookmarks',
  '书签',
  '书签栏',
  '书签工具栏',
  '书签菜单',
  '其他书签',
  '收藏夹',
  '收藏夹栏'
]);

function tagOf(node: BookmarkNodeLike): string {
  return node.tagName.toUpperCase();
}

function childList(node: BookmarkNodeLike): BookmarkNodeLike[] {
  return Array.from(node.children);
}

function findDirectChild(node: BookmarkNodeLike, tag: string): BookmarkNodeLike | null {
  for (const child of childList(node)) {
    if (tagOf(child) === tag) return child;
  }
  return null;
}

function findNestedDl(node: BookmarkNodeLike): BookmarkNodeLike | null {
  for (const child of childList(node)) {
    const tag = tagOf(child);
    if (tag === 'DL') return child;
    if (tag === 'P') {
      const dl = findNestedDl(child);
      if (dl) return dl;
    }
  }
  return null;
}

function findSiblingDl(
  children: readonly BookmarkNodeLike[],
  startIndex: number
): BookmarkNodeLike | null {
  for (let i = startIndex + 1; i < children.length; i++) {
    const sib = children[i];
    const tag = tagOf(sib);
    if (tag === 'DL') return sib;
    if (tag === 'P') {
      const dl = findNestedDl(sib);
      if (dl) return dl;
      continue;
    }
    break;
  }
  return null;
}

function normalizeFolderPrefix(path: readonly string[], folderName: string): readonly string[] {
  const clean = folderName.trim();
  if (!clean) return path;
  if (path.length === 0 && IGNORED_ROOT_FOLDERS.has(clean.toLowerCase())) {
    return [];
  }
  return [...path, clean];
}

export function extractGroupsFromBookmarkRoot(
  root: BookmarkNodeLike,
  defaultGroupName: string
): Group[] {
  const buckets = new Map<string, Site[]>();
  const visitedDls = new Set<BookmarkNodeLike>();

  const addSite = (folderPath: readonly string[], link: BookmarkNodeLike) => {
    const rawHref = link.getAttribute('href')?.trim() ?? '';
    if (!isValidHttpUrl(rawHref)) return;

    const rawName = link.textContent?.trim() ?? '';
    const name = rawName || getDomain(rawHref);
    const groupName = folderPath.length > 0 ? folderPath.join(' / ') : defaultGroupName;

    let sites = buckets.get(groupName);
    if (!sites) {
      sites = [];
      buckets.set(groupName, sites);
    }
    sites.push({
      id: crypto.randomUUID(),
      name,
      url: rawHref
    });
  };

  const visitDl = (dl: BookmarkNodeLike | null, folderPath: readonly string[]) => {
    if (!dl || visitedDls.has(dl)) return;
    visitedDls.add(dl);
    walkContainer(dl, folderPath);
  };

  const walkContainer = (container: BookmarkNodeLike, folderPath: readonly string[]) => {
    const children = childList(container);

    for (let i = 0; i < children.length; i++) {
      const node = children[i];
      const tag = tagOf(node);

      if (tag === 'DL') {
        visitDl(node, folderPath);
        continue;
      }

      if (tag === 'P') {
        walkContainer(node, folderPath);
        continue;
      }

      if (tag === 'A') {
        addSite(folderPath, node);
        continue;
      }

      if (tag !== 'DT') continue;

      const heading = findDirectChild(node, 'H3');
      if (heading) {
        const nextPath = normalizeFolderPrefix(folderPath, heading.textContent ?? '');
        // Handle both nested <DL> inside unclosed <DT> and sibling <DL> after closed <DT>.
        visitDl(findNestedDl(node) ?? findSiblingDl(children, i), nextPath);
        continue;
      }

      const link = findDirectChild(node, 'A');
      if (link) {
        addSite(folderPath, link);
        continue;
      }

      visitDl(findNestedDl(node), folderPath);
    }
  };

  walkContainer(root, []);

  return Array.from(buckets, ([name, sites]) => ({
    id: crypto.randomUUID(),
    name,
    sites
  }));
}

export function parseBookmarkHtml(html: string, defaultGroupName: string): Group[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const root = doc.querySelector('dl') ?? doc.body;
  return extractGroupsFromBookmarkRoot(root, defaultGroupName);
}
