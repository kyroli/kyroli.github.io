<div align="center">
  <img src="./src/assets/logo.svg" alt="Kilonova" width="56" height="56">

# Kilonova

极简个人起始页与书签管理工具。

[在线演示](https://nypasu.github.io/kilonova-demo/) · **简体中文** · [English](./README.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/preview-dark.webp">
  <img src="./docs/preview-light.webp" alt="Kilonova 预览">
</picture>

</div>

## 功能特性

- **搜索与引擎**：支持内置及自定义搜索引擎切换，输入时按相关度实时筛选本地书签并高亮命中词（<kbd>/</kbd> 或 <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd>、<kbd>↑</kbd> <kbd>↓</kbd>、<kbd>Esc</kbd>）。
- **本地优先编辑**：无需后端或令牌即可在页面上直接增删改分组与书签，并支持跨分组拖拽排序。
- **自适应导航**：宽屏提供吸顶侧边目录导轨，窄屏与移动端提供吸顶横向分类栏。
- **主题与语言**：浅色/深色主题自动跟随系统偏好（支持手动切换），自动适配简体中文与英文界面。
- **备份与同步**：浏览器本地持久化并支持跨标签页同步，提供 JSON 导入导出、浏览器书签 HTML 导入及可选的 GitHub 云端同步。

基于现代 Web 标准构建，建议使用最新版 Chromium 内核浏览器或 Firefox。

## GitHub 同步

无需自建后端，可将书签与自定义搜索引擎（`profile.json`）直接同步至指定 GitHub 仓库：

1. 准备一个用于存放数据的仓库（格式为 `用户名/仓库名`）。
2. 生成一个仅授权该仓库的 **Fine-grained Personal Access Token (PAT)**，勾选 **Contents: Read and write** 权限。
3. 点击右上角**设置**按钮，填入仓库名与令牌即可连接同步。

> [!TIP]
> 当本地数据与云端版本存在差异时，页面会提示选择**覆盖云端**或**采用云端**；也可随时断开连接，本地书签会完整保留。

## 部署与开发

Fork 本仓库，在 **Settings → Pages → Source** 中选择 **GitHub Actions**，推送至 `main` 分支即可自动构建发布。

本地开发需要 **Node.js** 与 **pnpm**：

```bash
pnpm install
pnpm dev       # 启动开发服务器
pnpm format    # 格式化代码并整理导入
pnpm lint      # 运行 Biome 检查
pnpm check     # 运行 TypeScript 与 Svelte 类型检查
pnpm test      # 运行核心单元测试
pnpm build     # 构建生产产物
```

## 开源协议

基于 [AGPL-3.0-or-later](./LICENSE) 协议开源。
