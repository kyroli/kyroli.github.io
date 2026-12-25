<div align="center">
  <img src="./src/assets/logo.svg" alt="Kilonova" width="56" height="56">

# Kilonova

A minimal personal startpage and bookmark manager.

[Live Demo](https://nypasu.github.io/kilonova-demo/) · [简体中文](./README_zh.md) · **English**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/preview-dark.webp">
  <img src="./docs/preview-light.webp" alt="Kilonova preview">
</picture>

</div>

## Features

- **Search & Engines**: Switch between built-in or custom search engines while filtering local bookmarks by relevance with highlighted matches (<kbd>/</kbd> or <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd>, <kbd>↑</kbd> <kbd>↓</kbd>, <kbd>Esc</kbd>).
- **Local-First Editing**: Add, edit, and reorder groups or shortcuts directly on the page with cross-group drag-and-drop, without needing a backend or token.
- **Adaptive Navigation**: Sticky side rail on wide screens and a sticky horizontal category bar on narrow viewports.
- **Theme & Locale**: Follows system light/dark preference with manual toggle, and adapts automatically to English and Simplified Chinese.
- **Backup & Sync**: Local browser persistence with cross-tab sync, JSON export/restore, browser bookmarks HTML import, and optional GitHub sync.

Built on modern web standards. Recommended on recent Chromium-based browsers or Firefox.

## GitHub Sync

Store and sync your bookmarks and custom engines (`profile.json`) in a GitHub repository:

1. Prepare a repository (`username/repo`) to hold your data.
2. Create a **Fine-grained Personal Access Token (PAT)** scoped to that repository with **Contents: Read and write** permission.
3. Click the **Settings** button in the top-right corner and enter your repository and token.

> [!TIP]
> If local data differs from the cloud version, Kilonova lets you choose **Overwrite Cloud** or **Use Cloud**. You can also disconnect at any time without losing local bookmarks.

## Deploy & Development

Fork this repository and set **Settings → Pages → Source** to **GitHub Actions**. Pushing to `main` builds and deploys automatically.

Local development requires **Node.js** and **pnpm**:

```bash
pnpm install
pnpm dev       # Start dev server
pnpm format    # Format and organize imports
pnpm lint      # Run Biome checks
pnpm check     # Run TypeScript and Svelte checks
pnpm test      # Run core unit tests
pnpm build     # Build for production
```

## License

Licensed under [AGPL-3.0-or-later](./LICENSE).
