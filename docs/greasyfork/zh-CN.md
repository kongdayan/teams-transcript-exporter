## Teams Meeting Exporter

**打开文字记录，看到「已就绪」就能直接下载。** 支持的 SharePoint Stream 页面会自动准备文字记录，不用滚到底，也不用暂停播放。

1. 安装[篡改猴（Tampermonkey）](https://www.tampermonkey.net/)，再点本页上方的「安装此脚本」，在篡改猴里确认安装。
2. 刷新 Teams 会议回顾或 Stream 录像页，打开「文字记录」。
3. 看到「已就绪」后，选 **TXT** 看原文、**VTT** 做字幕、**JSON** 处理数据，点击「导出」。可以多选，一次下载多份文件。

没看到「已就绪」时可以先点「导出」。如果提示「滚动采集」，请暂停播放，保持页面在前台再采集。

![免滚动导出 TXT 和 VTT 示例](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/demo-zh-CN.gif)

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

文件在浏览器里生成。请只保存你有权留存的文字记录。音频导出、视频导出和 AI 分析是后续计划。

[GitHub](https://github.com/kongdayan/teams-transcript-exporter/blob/main/README.zh-CN.md) · MIT · wild goose · 独立项目，与微软无隶属关系。
