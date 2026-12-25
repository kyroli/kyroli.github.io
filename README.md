<div align="center">
  <img src="./src/assets/globe.svg" alt="Kilonova" width="64" height="64">

# Kilonova

A minimal personal browser startpage and bookmark manager built for modern browsers.

[Live Demo](https://nypasu.github.io/kilonova-demo/) · [简体中文](./README_zh.md) · **English**

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue?style=flat-square)](./LICENSE)
[![Svelte](https://img.shields.io/badge/Svelte-FF3E00?style=flat-square&logo=svelte&logoColor=white)](https://svelte.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Biome](https://img.shields.io/badge/Biome-60A5FA?style=flat-square&logo=biome&logoColor=white)](https://biomejs.dev/)

</div>

---

## Features

|                           |                                                                                                                                                                                                                                                     |
| :------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Search & Quick Jump**   | Switch between built-in or custom search engines while filtering local bookmarks by relevance as you type. Press <kbd>/</kbd> or <kbd>Ctrl</kbd> + <kbd>K</kbd> to focus, <kbd>↑</kbd> <kbd>↓</kbd> to select, and <kbd>Esc</kbd> to clear or blur. |
| **Drag-and-Drop Editing** | Enter Edit Mode (even without GitHub configured) to add, edit, manage custom search engines, or drag-to-reorder groups and site shortcuts directly on the page.                                                                                     |
| **Responsive Navigation** | Side category navigation on desktop and a sticky horizontal category bar on narrow viewports.                                                                                                                                                       |
| **Theme & Locale**        | Light and dark themes following your system preference (with manual override), plus automatic English and Simplified Chinese interface detection.                                                                                                   |
| **Local-First & Backup**  | Saved locally in the browser with cross-tab sync, JSON export/restore, browser bookmarks HTML import, and optional GitHub cloud sync (with disconnect support).                                                                                     |

## GitHub Sync

Sync bookmarks (`profile.json`) directly to a GitHub repository with no backend required:

1. Prepare a GitHub repository (`username/repo`) for your data.
2. Create a **Fine-grained Personal Access Token (PAT)** scoped only to that repository with **Contents: Read and write** permission.
3. Open **Settings** in Kilonova and enter your repository and token.

> [!TIP]
> If local unsaved edits conflict with newer cloud data, Kilonova prompts you to either overwrite the cloud version or reset to remote.

## Development

Requires **Node.js** and **pnpm**.

```bash
pnpm install   # Install dependencies
pnpm dev       # Start development server
pnpm format    # Format code and sort imports
pnpm lint      # Run Biome checks
pnpm check     # Run TypeScript and Svelte checks
pnpm test      # Run core unit tests
pnpm build     # Build for production
```

## License

Licensed under the [GNU Affero General Public License v3.0](./LICENSE) (`AGPL-3.0-or-later`).
