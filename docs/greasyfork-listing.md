# Greasy Fork listing copy

Copy only the matching language section into the public listing. The maintainer checklist below is not public listing content.

## English

## Summary
Export Microsoft Teams and SharePoint Stream meeting transcripts as **TXT**, **WebVTT**, or **JSON** with a clean **Microsoft Fluent 2** floating toolbar — even when the built-in download button is unavailable. Supports 6 languages (**English, 简体中文, Français, Deutsch, 한국어, 日本語**), adaptive Light/Dark mode, and a collapsible floating pill. All processing stays 100% local in your browser.

## Usage
1. Open the meeting recap or SharePoint Stream recording and load the **Transcript** panel.
2. Clear transcript search. Pause playback before DOM collection and keep the tab in the foreground.
3. Choose `TXT`, `VTT`, or `JSON` and click **Export**. Live progress is shown and collection can be cancelled anytime.
4. Click the minimize button (`—`) to collapse the bar into a compact floating icon when not needed.
5. If migrating from the separate local script named “Teams 回放文字记录导出”, disable that script first, then install this version and reload the meeting page.

## Completeness and timing
The script prefers structured transcript data and falls back to scrolling the visible list. Stable IDs preserve repeated speech. When the page provides a total, the script checks both the count and consecutive positions, retries missing entries, and stops if gaps remain. When no total is available, the export is explicitly marked `unverified`.

TXT and JSON retain meeting-event rows. VTT contains speech only; DOM-based end times are inferred from the next start time, with a five-second final cue. Use TXT or JSON if speech timestamps are unavailable. JSON includes normalized entries and completeness metadata.

## Updates, AI install, and disclaimer
Greasy Fork installations use the Greasy Fork update channel. Installations from GitHub use the GitHub channel. Enable update checks in your userscript manager; locally edited copies may need manual updates.

[Source & Release Notes](https://github.com/kongdayan/teams-transcript-exporter) · [AI Auto-Install Guide (`llms.txt`)](https://github.com/kongdayan/teams-transcript-exporter/blob/main/llms.txt) · [Report an issue](https://github.com/kongdayan/teams-transcript-exporter/issues)

**Disclaimer:** Only export content you are authorized to access and retain. Do not include confidential transcripts or signed URLs in public issues. Provided AS-IS under the MIT License by **wild goose**; not affiliated with or endorsed by Microsoft.

## 简体中文

## 简介
采用 **Microsoft Fluent 2** 风格浮动工具栏，将你有权查看的 Microsoft Teams 或 SharePoint Stream 会议文字记录导出为 **TXT**、**WebVTT** 或 **JSON**，即使页面没有提供下载按钮。支持 6 国语言（**简体中文、English、Français、Deutsch、한국어、日本語**）、浅色/深色主题自适应与一键最小化悬浮球。所有处理均 100% 在浏览器本地完成，不上传任何会议内容。

## 使用方法
1. 打开会议回顾或 SharePoint Stream 录制，加载**转录 / 文字记录**面板。
2. 清空转录搜索框；页面采集前暂停视频，并保持标签页在前台。
3. 选择 `TXT`、`VTT` 或 `JSON`，点击**导出**。工具栏实时显示进度条并支持随时取消。
4. 点击最小化按钮（`—`）可将工具栏收起为紧凑悬浮图标，避免遮挡播放器。
5. 如果此前使用独立本地脚本“Teams 回放文字记录导出”，请先停用旧脚本，再安装本版本并刷新会议页面。

## 完整性与字幕时间
优先读取原生结构化转录，失败时自动滚动采集页面列表。按稳定 ID 合并，保留重复发言。页面提供总数时核对条数与连续序号，缺失条目会慢速重试，仍缺失则停止导出。没有总数时，导出状态和文件名会明确标注完整性未核验。

TXT 和 JSON 保留会议事件行；VTT 只输出发言。页面采集的字幕结束时间由下一条开始时间推算，最后一条延长 5 秒。发言缺少时间戳时请使用 TXT 或 JSON。JSON 包含规范化条目和完整性信息。

## 更新、AI 安装与免责声明
从 Greasy Fork 安装的版本使用 Greasy Fork 更新通道，从 GitHub 安装的版本使用 GitHub 更新通道。请在脚本管理器中开启检查更新；经过本地修改的副本可能需要手动更新。

[源码与发布说明](https://github.com/kongdayan/teams-transcript-exporter) · [AI 自动安装文档（`llms.txt`）](https://github.com/kongdayan/teams-transcript-exporter/blob/main/llms.txt) · [问题反馈](https://github.com/kongdayan/teams-transcript-exporter/issues)

**免责声明：** 请仅导出你有权访问和保存的内容，勿将机密会议记录或临时签名链接发布到公开问题中。本脚本由 **wild goose** 以 MIT 许可证按现状提供，与 Microsoft 无任何隶属或背书关系。

## Maintainer checklist (not listing content)

- Publish the readable userscript from the reviewed, merged `main` branch; do not minify it.
- Keep the MIT license, author `wild goose`, stable script name/namespace, and 6-locale metadata (`en`, `zh-CN`, `fr`, `de`, `ko`, `ja`).
- Use English as the default listing language and Simplified Chinese as a localized description; use Markdown for both.
- Source syncing is configured in Greasy Fork Admin to automatically check `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js` periodically. No push webhook or description syncing is configured.
- After a version bump, verify the public Greasy Fork version and downloadable code. The platform rewrites update/download URLs to its own channel; the executable body should still match GitHub.
- Keep listing descriptions accurate and exclude this checklist from the public description.
- Verify exports using non-confidential fixtures; never publish meeting content, credentials, or signed transcript URLs.
