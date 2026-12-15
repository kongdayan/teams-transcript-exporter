## Teams Meeting Exporter

**一键导出 Teams 会议文字记录与 SharePoint Stream 录音音频，免滚动采集。** 直接在悬浮面板勾选需要导出的项目，按已保存配置一键保存 **TXT / VTT / JSON**（支持按发言人拆分）与 **M4A / WAV** 音频，并自动记入可一键复制给 AI 的**本地历史表格页**。

1. 安装[篡改猴（Tampermonkey）](https://www.tampermonkey.net/)，再点本页上方的「安装此脚本」，在篡改猴里确认安装。
2. 刷新 Teams 会议回顾或 Stream 录像页并打开「文字记录」（在 Stream 上播放或刷新一次即可加载音频流）。
3. 勾选 **文字记录** 与/或 **音频**（点击行标可展开配置多选格式、**按发言人拆分**、**M4A / WAV** 与并发数），点击底部通栏「**一键导出**」按钮即可。
4. **自动检测与手动标记**：已导出过的会议自动静默防重复；旧录像如已自行下载过，可点「**已自行下载？标记为手动完成**」跳过后续提示。
5. **独立历史表格页（`🕒`）**：点击「**完整表格页**」可搜索与筛选（全部 / 脚本 / 手动），支持**一键复制 (AI)**（Markdown 表格）及导出 **TXT / CSV**。

没看到「已就绪」时可以先点「导出」。如果提示「滚动采集」，请暂停播放，保持页面在前台再采集。

![浅色与深色悬浮面板：行内勾选高亮、一键导出主按钮与悬浮球](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/ui-showcase.png)

![独立导出历史表格页：一键复制给 AI 与导出 TXT / CSV](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/history-table-zh-CN.png)

### 让 AI 帮你安装（复制给能操作浏览器的助手）

```text
请在我当前的浏览器和用户配置中安装 Teams Meeting Exporter。
项目主页是 https://github.com/kongdayan/teams-transcript-exporter
1. 检查是否已安装篡改猴（Tampermonkey）。若没有，从 https://www.tampermonkey.net/
   进入当前浏览器的官方扩展商店并发起安装。需要确认权限时让我操作。
2. 打开 https://greasyfork.org/zh-CN/scripts/593870-teams-transcript-exporter
   核对编号 593870、作者 wild goose 和脚本名“Teams 会议文字记录导出器”。
   点击“安装此脚本”，在篡改猴中完成安装。已有同一脚本时按需原位更新，不要重复安装。
3. 打开篡改猴管理面板，确认只启用了一份，告诉我版本号。
   遇到浏览器确认或组织策略限制时停下并提示我。不要打开会议或下载文字记录。
```

文件与台账均在本地浏览器生成（绝不保存正文内容或令牌）。请只保存你有权留存的会议内容。视频导出与内置 AI 分析是后续计划。

[GitHub](https://github.com/kongdayan/teams-transcript-exporter/blob/main/README.zh-CN.md) · MIT · wild goose · 独立项目，与微软无隶属关系。
