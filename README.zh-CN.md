# Teams Meeting Exporter

[English](README.md) · [从 Greasy Fork 安装](https://greasyfork.org/zh-CN/scripts/593870-teams-transcript-exporter) · [让 AI 帮你安装](#让-ai-帮你安装)

**一键保存 Teams 会议文字记录与 SharePoint Stream 录音音频，不用一路滚到底。** 打开 Teams 会议回顾或 Stream 录像页，直接勾选上方需要导出的项目，即可按已保存方案一键导出 **TXT / VTT / JSON**（支持按发言人拆分）与 **M4A / WAV** 音频；已导出过的会议自动静默防重复，并提供可一键复制给 AI 的**独立历史记录表格页**。

![浅色与深色模式下的新版悬浮面板，展示行内勾选高亮、已导出标记、自动未导出提示、通栏一键导出主按钮、手动完成标记及收缩悬浮球进度环。](docs/assets/ui-showcase.png)

## 首次安装

1. 从[篡改猴（Tampermonkey）官网](https://www.tampermonkey.net/)进入浏览器扩展商店，安装扩展。
2. 打开 [Greasy Fork 脚本 #593870](https://greasyfork.org/zh-CN/scripts/593870-teams-transcript-exporter)，点击「安装此脚本」，再在篡改猴里点击「安装」。

安装页仍显示「**Teams 会议文字记录导出器**」（Teams Transcript Exporter）。如果你已经装过，保留现有脚本即可。

## 让 AI 帮你安装

如果你的 AI 助手能操作浏览器，可以直接复制下面这段话，跳过手动安装。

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

需要排查安装问题时，可让助手参考[安装与验证指南](docs/ai-install.md)。

## 下载文字记录与音频

1. **打开会议页面**。进入 Teams 网页版的「会议回顾 → 文字记录」，或打开 SharePoint Stream 录像页并展开「转录」面板；在 Stream 上播放或刷新一次即可自动捕获音频流。
2. **勾选要导出的项目与配置**。直接点击「文字记录」和「音频」左侧圆圈勾选（选中高亮、未选置灰）；点击行标可展开配置抽屉，调整多选格式、**按发言人拆分**、**M4A / WAV** 与下载并发度（`4 / 6 / 8`）。
3. **通栏一键导出**。点击底部全宽「**一键导出**」按钮即可按当前方案顺序下载全部勾选项，也可点击每行右侧次要按钮单独导出；点击顶栏「`—`」可收缩为可拖拽悬浮球。

| 格式 | 适用场景 |
| --- | --- |
| **TXT** | 阅读原文、整理纪要，保留发言人与时间（支持合并或按发言人拆分） |
| **VTT** | 为录像配时间轴字幕 |
| **JSON** | 结构化逐条发言、时间戳与完整性核验信息，适合程序或 AI 处理 |
| **M4A** | SharePoint Stream 原始 AAC 音频本地解密无损封装，下载速度最快 |
| **WAV** | 浏览器本地转码 16-bit PCM 无压缩音频，便于剪辑或本地语音模型识别 |

## 自动检测、手动标记与 AI 历史表格页

- **自动检测防重复（顶栏 `自动`）**：打开会议后自动比对跨站本地台账（Teams 与 Stream 互通）。已全部导出时保持静默；发现未导出的就绪资源时在底部提示并支持一键补齐。
- **旧会议手动标记完成**：使用脚本前已经自行下载过的录像，可直接点击底部「**已自行下载？标记为手动完成**」，后续再次打开将静默跳过，不再重复提示。
- **独立历史表格页（`🕒` → `完整表格页`）**：打开清爽的全屏表格页面，含汇总统计卡片、关键词搜索与方式筛选（全部 / 脚本 / 手动），支持**一键复制 (AI)**（标准 Markdown 表格）以及导出 **TXT / CSV**（内置 UTF-8 BOM，Excel 打开中文不乱码）。

![独立本地导出记录表格页，展示会议统计卡片、脚本/手动筛选、一键复制 AI Markdown 表格与导出 TXT / CSV 功能。](docs/assets/history-table-zh-CN.png)

<details>
<summary>没看到工具栏或「已就绪」？音频未加载或文件不完整？</summary>

- 安装后刷新会议页，打开文字记录。检查浏览器是否允许篡改猴运行用户脚本。
- 没出现「已就绪」时，可以先点「导出」。如果出现「滚动采集」，请暂停播放并保持页面在前台，再点击该按钮。旧版页面可能会自动滚动。
- 在 SharePoint Stream 上，如果「音频」仍在等待加载，请播放或刷新一次视频让 DASH 音频清单加载。
- 文件名带 `-unverified` 表示无法核验总数，带 `-partial` 表示只找回了部分内容。需要完整记录时请重试。
- 浏览器提示限制多文件下载时，允许该站点多文件下载，或每次只选一种格式。

</details>

所有导出文件与本地台账均在你的浏览器中生成（`exportHistory` 仅保存会议标题、时间与资源标记，绝不存储会议正文或访问令牌），不会上传至任何第三方服务器。请只保存你有权留存的会议内容。

**后续计划**　视频导出与内置 AI 分析。

[格式示例与技术说明](docs/reference.zh-CN.md) · [版本记录](https://github.com/kongdayan/teams-transcript-exporter/releases) · [反馈问题](https://github.com/kongdayan/teams-transcript-exporter/issues) · [参与贡献](CONTRIBUTING.md) · [MIT 许可证](LICENSE)

由 **wild goose** 独立开发，与微软无隶属关系。
