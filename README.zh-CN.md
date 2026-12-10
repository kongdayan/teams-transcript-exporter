# Teams 会议文字记录导出器

[![Version](https://img.shields.io/github/v/release/kongdayan/teams-transcript-exporter?style=flat-square&color=5b5fc7)](https://github.com/kongdayan/teams-transcript-exporter/releases)
[![CI](https://github.com/kongdayan/teams-transcript-exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/kongdayan/teams-transcript-exporter/actions/workflows/ci.yml)
[![Greasy Fork](https://img.shields.io/badge/Greasy%20Fork-593870-670000?style=flat-square)](https://greasyfork.org/zh-CN/scripts/593870-teams-transcript-exporter)
[![Languages](https://img.shields.io/badge/i18n-EN%20%7C%20ZH%20%7C%20FR%20%7C%20DE%20%7C%20KO%20%7C%20JA-2b88d8?style=flat-square)](#多语言支持)
[![Privacy](https://img.shields.io/badge/privacy-100%25%20%E6%9C%AC%E5%9C%B0%E5%A4%84%E7%90%86-107c10?style=flat-square)](#隐私与权限)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

[English](README.md) · [简体中文](README.zh-CN.md) · [AI 自动安装文档 (`llms.txt`)](llms.txt) · [Greasy Fork](https://greasyfork.org/zh-CN/scripts/593870-teams-transcript-exporter)

这是一款注重隐私、采用 **Microsoft Fluent 2** 微软审美风格的油猴（Tampermonkey / Violentmonkey）用户脚本。当 Microsoft Teams 或 SharePoint Stream 页面未提供文字记录下载按钮时，可将你有权查看的会议文字记录一键导出为 **TXT**、**WebVTT** 或 **JSON**。

所有解析与文件生成均 **100% 在浏览器本地完成**，不上传任何会议内容，无统计、无广告、无外部依赖。

## 效果预览

![Teams 会议文字记录导出器 Fluent 2 交互演示](docs/assets/demo.gif)

![Fluent 2 深色与浅色主题工具栏对比](docs/assets/ui-showcase.png)

> 透明去背高清单图（便于媒体/文档引用）：[深色模式 (`ui-dark.png`)](docs/assets/ui-dark.png) · [浅色模式 (`ui-light.png`)](docs/assets/ui-light.png)

---

## 核心特性

- **Microsoft Fluent 2 / Teams 原生风格 UI**：亚克力半透明浮动工具栏，自动适配浅色/深色主题，提供实时可视化进度条、语义化状态提示与一键最小化悬浮球，绝不遮挡视频进度条。
- **原生数据优先 + 完整性核验兜底**：优先读取 Teams 结构化文字记录以获得精确发言人与 ISO 8601 时间轴；不可用时自动切换至虚拟列表滚动采集，按稳定 ID 去重（保留重复发言）、核验总数与连续序号、缺漏慢速重试，并自动恢复滚动位置。
- **超长会议恢复机制**：原生请求分别设置响应头与流式读取空闲超时，临时失败最多重试三次，并保留签名 URL 和更完整的缓存。DOM 采集在持续推进时继续运行，优先定向补齐少量缺漏，采用 30 秒无进展超时与按条目数调整的总安全上限（最长 30 分钟）。
- **原生 VTT 与分页**：支持 JSON 和 WebVTT 原生转录，校验 HTTPS 与主机范围、防止分页循环，最多合并 50 页，并缓存完整结果供后续导出复用。
- **后台感知与部分恢复**：标签页隐藏时暂停 DOM 扫描，默认采集预算不计入后台时间；浏览器支持时申请屏幕 Wake Lock。若完整性检查失败但已收集到内容，可点击“导出已收集（不完整）”，生成带 `-partial` 后缀的文件并明确提示条目数与不完整状态。取消、切换会议、搜索未清空或视频播放中的错误不会开放部分导出。
- **多格式导出**：支持 **TXT**（阅读/AI 总结）、**WebVTT**（标准字幕）与结构化 **JSON**（含完整性元数据）。
- **6 国语言界面（i18n）**：根据页面或浏览器语言自动匹配 **简体中文、English、Français、Deutsch、한국어、日本語**，同时适配多语言 Teams 页面的时长格式与搜索框检测，无需手动语言下拉框。
- **零依赖 & 严格 CI/CD 门禁**：单文件可读源码（体积预算：源码 100 KB / gzip 30 KB），每次 PR 自动执行代码风格 Lint、多语言词条一致性、权限最小化审计、编译加载耗时与内存占用基准检查。

---

## 快速安装

### 方式一：一键安装（推荐）

1. 安装用户脚本管理器：[Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)。
2. 通过 **[Greasy Fork](https://greasyfork.org/zh-CN/scripts/593870-teams-transcript-exporter)** 一键安装，或点击 **[GitHub 脚本直链](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js)** 安装。
3. 打开 Teams 会议回顾或 SharePoint Stream 录制页，切换到**文字记录（Transcript）**选项卡。
4. 清空转录搜索框；若需页面采集，请暂停视频播放并保持标签页在前台。
5. 多选所需格式（`TXT`、`VTT`、`JSON`），点击**导出**，一次采集即可生成所有选中的文件。
6. 拖拽六点手柄移动悬浮栏，也可直接拖动最小化后的悬浮球；位置和所选格式会在本地保存。

### 方式二：交给 AI 助手自动安装（零手动操作）

如果你使用支持浏览器的 AI 助手（如 Antigravity、Codex、Claude、ChatGPT、Cursor 等），只需把项目地址发给 AI：

> “请阅读 `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/llms.txt`，帮我在浏览器的 Tampermonkey 中安装并验证 Teams Transcript Exporter。”

详见机器可读文档 [llms.txt](llms.txt) 与 [docs/ai-install.md](docs/ai-install.md)。

> **从旧本地脚本迁移？** 如果此前安装了名为“Teams 回放文字记录导出”的本地脚本，请先在脚本管理器中停用旧脚本，再安装本正式版本并刷新页面，避免出现双工具栏或滚动冲突。

---

## 导出格式说明

| 格式 | 适用场景 | 说明 |
| --- | --- | --- |
| **TXT** | 阅读、会议纪要、投喂 AI 总结 | `[HH:MM:SS \| 发言人] 发言内容`，保留会议事件行 |
| **VTT** | 视频字幕、播放器加载 | 标准 `WEBVTT` 格式，含 `<v 发言人>` 标签，仅含发言且校验时间戳 |
| **JSON** | 二次开发、自动化处理 | 统一规范结构：`{ title, exportedAt, source, complete, expectedCount, count, entries }` |

---

## 多语言支持

脚本优先根据 Teams 页面语言、再按浏览器首选语言自动匹配界面，不支持的语言回退到英文。没有手动语言下拉框，也不会翻译会议原文：

| 语言代码 | 语言 | Greasy Fork 元数据 | 本地化时长与页面选择器 |
| --- | --- | :---: | :---: |
| `en` | English（默认） | 支持 | 支持 |
| `zh-CN` | 简体中文 | 支持 | 支持 |
| `fr` | Français | 支持 | 支持 |
| `de` | Deutsch | 支持 | 支持 |
| `ko` | 한국어 | 支持 | 支持 |
| `ja` | 日本語 | 支持 | 支持 |

---

## 自动更新

- **GitHub 通道**：通过 GitHub 直链安装后，脚本使用固定的 `@updateURL`（`teams-transcript-export.meta.js`）与 `@downloadURL`（`teams-transcript-export.user.js`）跟踪 `main` 分支，版本号递增并合入 `main` 后自动推送更新。
- **Greasy Fork 通道**：通过 Greasy Fork 安装的版本使用其独立更新通道，并已配置周期性从 GitHub `main` 自动同步源码。

---

## 工作原理

1. **尽早观察网络（`@run-at document-start`）**：被动检查 Teams 自身的转录 `fetch` / `XMLHttpRequest` 响应，读取 JSON 或 WebVTT（`text/vtt`）条目及临时下载链接。遇到分页响应（`@odata.nextLink` 等）时自动请求并拼接，最多 50 页，校验 HTTPS 与主机范围、防止循环，并过滤 `/media` 二进制流。
2. **完整性核验与恢复**：将原生条目与当前页面列表及预期总数交叉核验，允许原生与 DOM 时间戳存在 1 秒精度差。请求分别设置响应头、流式空闲与非流式超时，临时失败最多重试三次；链接过期或 SPA 路由不匹配时回退到 DOM 采集。
3. **虚拟列表核验采集**：受控滚动、按稳定 ID 去重（保留重复发言），核验总数与连续 `1..N` 序号，优先定向补洞，并恢复原始滚动位置。采用 30 秒无进展超时与按条目数动态调整的总上限，最长 30 分钟。
4. **后台保护**：标签页隐藏时暂停 DOM 扫描，回到前台后继续；默认采集预算不计入后台时间。浏览器支持时申请 Screen Wake Lock，帮助采集期间保持屏幕唤醒。
5. **明确报告完整性**：页面未提供总数时，状态栏与文件名标注 `unverified`。若完整性检查失败但已收集到内容，可点击“导出已收集（不完整）”，生成带 `-partial` 后缀和不完整元数据的文件。取消、切换会议、搜索未清空或视频播放中的错误不会开放部分导出。

---

## 隐私与权限

本项目严格遵循**最小权限原则**，每次 PR 均通过 `npm run audit:permissions` 自动审计：

| 权限 / 作用范围 | 用途 |
| --- | --- |
| `GM_getValue` / `GM_setValue` | 仅在本地保存多选导出格式与悬浮栏位置 |
| `unsafeWindow` | 被动观察页面自身发起的转录 `fetch` / `XMLHttpRequest` 响应 |
| `@match`（仅 Teams 与 SharePoint 回放页） | 严格限定生效域名，绝不注入无关网站 |
| 外部网络 / 第三方脚本 | **无。** 禁用 `@require`、`@connect`，无任何数据上报或遥测 |

---

## 开发与 CI/CD 质量门禁

发布脚本保持源码可读，无需构建步骤、无运行时依赖。每次 PR 都会在 Node 20 与 22 环境下自动运行全套检查：

```bash
npm ci
npm run verify
```

| 检查项 | 命令 | 检查内容 |
| --- | --- | --- |
| 元数据与合规 | `scripts/validate-userscript.mjs` | 6 国语言元数据、版本一致性、Greasy Fork 规则 |
| 元数据同步 | `scripts/sync-userscript-metadata.mjs --check` | 确保 `.meta.js` 与 `.user.js` 头部完全一致 |
| 代码风格与 i18n | `npm run lint` | 代码规范、换行/缩进检查、6 国语言词条完整性校验 |
| 权限与隐私审计 | `npm run audit:permissions` | `@grant` / `@match` 白名单校验、禁止正文外链 |
| 单元与 DOM 回归测试 | `npm test`（CI：`node --test --experimental-test-coverage`） | 解析逻辑、多语言、虚拟滚动完整性、Shadow DOM 交互、发版校验；CI 输出覆盖率摘要 |
| 依赖安全审计 | `npm audit --audit-level=high`（CI） | 阻断已知高危与严重依赖漏洞，包含开发依赖 |
| 编译耗时与资源占用 | `npm run bench` | 文件体积、V8 编译耗时、冷启动加载耗时、2000 条导出延迟与堆内存增量 |

版本标签（`v*.*.*`）会触发独立发版流水线：核对 package、脚本、元数据版本与更新日志，运行 `npm run verify`，然后以该版本更新日志为发布说明，上传脚本、元数据和 `SHA256SUMS.txt`。Dependabot 每周检查 npm 与 GitHub Actions 依赖更新。

贡献规范与安全说明请参阅 [CONTRIBUTING.md](CONTRIBUTING.md) 和 [SECURITY.md](SECURITY.md)。

---

## 免责声明

- **独立开源项目**：本项目由 **wild goose** 开发维护，**与 Microsoft Corporation 无任何隶属、授权或赞助关系**。“Microsoft”与“Microsoft Teams”均为 Microsoft Corporation 的注册商标。
- **合规与授权责任**：请仅导出你有权访问、下载与保存的会议文字记录。使用者需自行承担遵守所在组织 IT 规范、保密协议及当地数据隐私法规的责任。
- **按现状提供**：本软件依据 [MIT 许可证](LICENSE) 按“现状（AS IS）”提供，不附带任何明示或暗示的担保。Microsoft 可能随时调整 Teams 或 SharePoint 的内部接口与页面结构。
- **反馈隐私提示**：提交公开 Issue 时，切勿附带任何机密会议内容、租户信息、Cookie、访问令牌或临时签名链接。

---

## 致谢

API 优先兜底的思路参考了 Exis 的 [MS Teams Transcript Downloader Gist](https://gist.github.com/exisz/746cad1c40292c8f9386af7826321856)。本仓库未复制其中任何源代码。

## 许可证

[MIT](LICENSE) © 2026 wild goose
