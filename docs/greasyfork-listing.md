# Greasy Fork listing copy

Copy only the matching language section into the public listing. The maintainer checklist below is not public listing content.

## English

## Summary
Export the Teams or SharePoint Stream transcript you can view as TXT, WebVTT, or JSON. Supports meeting recaps, Stream replay pages, and embedded transcript players. English and Simplified Chinese interfaces are included. All processing stays in your browser; no meeting content is uploaded.

## Usage
1. Open the meeting recap or Stream recording and load the Transcript panel.
2. Clear transcript search. Pause playback before DOM collection and keep the tab in the foreground.
3. Choose TXT, VTT, or JSON and click Export. Progress is shown and collection can be cancelled.
4. If migrating from the separate local script named “Teams 回放文字记录导出”, disable that script first, then install this version and reload the meeting page.

## Completeness and timing
The script prefers structured transcript data and falls back to scrolling the visible list. Stable IDs preserve repeated speech. When the page provides a total, the script checks both the count and consecutive positions, retries missing entries, and stops if gaps remain. When no total is available, the export is explicitly marked unverified.

TXT and JSON retain meeting-event rows. VTT contains speech only; DOM-based end times are inferred from the next start time, with a five-second final cue. Use TXT or JSON if speech timestamps are unavailable. JSON includes normalized entries and completeness metadata.

## Updates and support
Greasy Fork installations use the Greasy Fork update channel. Installations from GitHub use the GitHub channel. Enable update checks in your userscript manager; locally edited copies may need manual updates.

[Source, releases, and installation guide](https://github.com/kongdayan/teams-transcript-exporter) · [Report an issue](https://github.com/kongdayan/teams-transcript-exporter/issues)

Only export content you are authorized to access and retain. Do not include confidential transcripts or signed URLs in public issues. MIT licensed; not affiliated with Microsoft.

## 简体中文

## 简介
将你有权查看的 Teams 或 SharePoint Stream 转录导出为 TXT、WebVTT 或 JSON。支持会议回顾、Stream 回放页和嵌入式转录播放器，界面支持英文和简体中文。所有处理都在浏览器本地完成，不上传会议内容。

## 使用方法
1. 打开会议回顾或 Stream 录制，加载“转录 / 文字记录”面板。
2. 清空转录搜索框；页面采集前暂停视频，并保持标签页在前台。
3. 选择 TXT、VTT 或 JSON，点击“导出”。采集过程显示进度，支持取消。
4. 如果此前使用独立本地脚本“Teams 回放文字记录导出”，请先停用旧脚本，再安装本版本并刷新会议页面。

## 完整性与字幕时间
优先读取原生结构化转录，失败时自动滚动采集页面列表。按稳定 ID 合并，保留重复发言。页面提供总数时核对条数与连续序号，缺失条目会慢速重试，仍缺失则停止导出。没有总数时，导出状态和文件名会明确标注完整性未核验。

TXT 和 JSON 保留会议事件行；VTT 只输出发言。页面采集的字幕结束时间由下一条开始时间推算，最后一条延长 5 秒。发言缺少时间戳时请使用 TXT 或 JSON。JSON 包含规范化条目和完整性信息。

## 更新与反馈
从 Greasy Fork 安装的版本使用 Greasy Fork 更新通道，从 GitHub 安装的版本使用 GitHub 更新通道。请在脚本管理器中开启检查更新；经过本地修改的副本可能需要手动更新。

[源码、发布版本与安装说明](https://github.com/kongdayan/teams-transcript-exporter) · [问题反馈](https://github.com/kongdayan/teams-transcript-exporter/issues)

请仅导出你有权访问和保存的内容，勿将机密会议记录或临时签名链接发布到公开问题中。MIT 开源许可，与 Microsoft 无隶属关系。

## Maintainer checklist (not listing content)

- Publish the readable userscript from the reviewed, merged `main` branch; do not minify it.
- Keep the MIT license, stable script name/namespace, and localized metadata.
- Use English as the default listing language and Simplified Chinese as a localized description; use Markdown for both.
- Source syncing is configured in Greasy Fork Admin to automatically check `https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js` periodically. No push webhook or description syncing is configured.
- After a version bump, verify the public Greasy Fork version and downloadable code. The platform rewrites update/download URLs to its own channel; the executable body should still match GitHub.
- Keep listing descriptions accurate and exclude this checklist from the public description.
- Verify exports using non-confidential fixtures; never publish meeting content, credentials, or signed transcript URLs.
