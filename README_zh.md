<div align="center">
  <img src="./src/assets/globe.svg" alt="Kilonova" width="64" height="64">

# Kilonova

面向现代浏览器的极简个人起始页与书签管理工具。

[在线演示](https://kyroli.github.io/kilonova-demo/) · **简体中文** · [English](./README.md)

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue?style=flat-square)](./LICENSE)
[![Svelte](https://img.shields.io/badge/Svelte-FF3E00?style=flat-square&logo=svelte&logoColor=white)](https://svelte.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Biome](https://img.shields.io/badge/Biome-60A5FA?style=flat-square&logo=biome&logoColor=white)](https://biomejs.dev/)

</div>

---

## 功能特性

|                    |                                                                                                                                                                                                   |
| :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **搜索与站内直达** | 支持在 Bing、Google、DuckDuckGo 与 Yandex 间切换，输入时同步匹配本地书签。按 <kbd>/</kbd> 或 <kbd>Ctrl</kbd> + <kbd>K</kbd> 聚焦，<kbd>↑</kbd> <kbd>↓</kbd> 选择结果，<kbd>Esc</kbd> 清空或失焦。 |
| **拖拽整理**       | 在编辑模式下直接增删改分组与网站快捷方式，并支持跨分组拖拽排序。                                                                                                                                  |
| **自适应导航**     | 桌面端提供侧边分组目录，窄屏与移动端提供吸顶横向分类栏。                                                                                                                                          |
| **主题与语言**     | 浅色/深色主题自动跟随系统偏好（支持手动切换），根据浏览器语言自动适配简体中文与英文界面。                                                                                                         |
| **本地优先与备份** | 数据持久化在浏览器本地并支持多标签页同步，支持 JSON 备份导出/恢复及可选的 GitHub 云端同步。                                                                                                       |

## GitHub 同步配置

无需自建后端，可直接将书签数据（`profile.json`）同步至指定 GitHub 仓库：

1. 准备一个用于存放数据的 GitHub 仓库（格式为 `用户名/仓库名`）。
2. 生成一个 **Fine-grained Personal Access Token (PAT)**，仅授权该仓库的 **Contents: Read and write** 权限。
3. 点击页面右上角**设置**图标，填入仓库名与令牌即可连接同步。

> [!TIP]
> 当本地未保存修改与云端新版本冲突时，页面会提示选择覆盖云端或重置为云端版本。

## 本地开发

需要 **Node.js** 与 **pnpm** 环境：

```bash
pnpm install   # 安装依赖
pnpm dev       # 启动开发服务器
pnpm format    # 格式化代码并整理导入
pnpm lint      # 运行 Biome 检查
pnpm check     # 运行 TypeScript 与 Svelte 类型检查
pnpm build     # 构建生产产物
```

## 开源协议

基于 [GNU Affero General Public License v3.0](./LICENSE)（`AGPL-3.0-or-later`）开源。
