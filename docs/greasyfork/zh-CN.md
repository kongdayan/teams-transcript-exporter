## 简介

采用 **Microsoft Fluent 2** 微软审美风格的浮动工具栏，将你有权查看的 Microsoft Teams 或 SharePoint Stream 会议文字记录导出为 **TXT**、**WebVTT** 或 **JSON**，即使页面没有提供下载按钮。

![Teams 会议文字记录导出器交互演示](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/demo.gif)

![Fluent 2 深浅色界面预览](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/ui-showcase.png)

- **Fluent 2 / Teams 原生风格**：亚克力半透明工具栏，浅色/深色主题自动适配，内置实时进度条与一键最小化悬浮球，不遮挡视频进度条。
- **内置 6 国语言**：自动识别或一键切换 **简体中文、English、Français、Deutsch、한국어、日本語**。
- **100% 本地隐私处理**：所有解析与文件生成均在浏览器本地完成，不上传会议内容，无统计、无广告。

## 使用方法

1. 打开 Microsoft Teams 会议回顾或 SharePoint Stream 录制页，切换到**文字记录（Transcript）**选项卡。
2. 清空转录搜索框；页面采集前请先暂停视频播放，并保持标签页在前台。
3. 选择 `TXT`、`VTT` 或 `JSON`，点击**导出**。采集过程实时显示进度，支持随时取消。
4. 点击最小化按钮（`—`）可将工具栏收起为紧凑悬浮图标。
5. 如此前安装过本地旧脚本“Teams 回放文字记录导出”，请先在脚本管理器中停用旧脚本并刷新页面。

## 完整性与格式说明

- 优先读取 Teams 原生结构化转录数据以获得精确发言人与时间轴；不可用时自动滚动采集页面虚拟列表，按稳定条目 ID 去重（保留重复发言）、核验总数与连续序号、缺漏慢速重试，并自动恢复滚动位置。
- 若页面未提供总数，状态栏与文件名会明确标注 `unverified`（完整性未核验）。
- **TXT** 与 **JSON** 保留会议事件行；**VTT** 仅输出发言字幕（页面采集的结束时间由下一条开始时间推算，最后一条延长 5 秒）。

## AI 自动安装与相关链接

- [GitHub 源码与发布说明](https://github.com/kongdayan/teams-transcript-exporter)
- [AI 自动安装文档（`llms.txt`）](https://github.com/kongdayan/teams-transcript-exporter/blob/main/llms.txt)
- [问题反馈](https://github.com/kongdayan/teams-transcript-exporter/issues)

## 免责声明

请仅导出你有权访问、下载与保存的会议文字记录。切勿在公开 Issue 中附带机密会议内容、Cookie、访问令牌或临时签名链接。本脚本由 **wild goose** 依据 [MIT 许可证](https://github.com/kongdayan/teams-transcript-exporter/blob/main/LICENSE)按现状提供，与 Microsoft Corporation 无任何隶属或背书关系。
