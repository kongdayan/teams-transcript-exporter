# Teams Meeting Exporter

[English](README.md) · [从 Greasy Fork 安装](https://greasyfork.org/zh-CN/scripts/593870-teams-transcript-exporter) · [让 AI 帮你安装](#让-ai-帮你安装)

**下载 Teams 会议文字记录，不用一路滚到底。** 打开 Teams 或 SharePoint Stream 的文字记录，看到「已就绪」后，选好格式，点击「导出」即可。播放中的视频也不用暂停。

![示例会议的文字记录保持原位，选中 TXT 和 VTT 后点击导出，两份文件一起生成。](docs/assets/demo-zh-CN.gif)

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

## 下载文字记录

1. **打开文字记录**。进入 Teams 网页版的「会议回顾 → 文字记录」，或打开 SharePoint Stream 回放旁的「转录」面板。清空搜索框。
2. **看一眼条数**。支持的 Stream 页面会自动核验已加载的记录。看到「已就绪 · 已核验 128 条」就可以直接下载，实际条数以你的会议为准。
3. **选格式，点「导出」**。可以多选，每种格式各存一份文件。下次打开时会记住你的选择。

| 你想做什么 | 选哪种格式 |
| --- | --- |
| 看原文、整理纪要，保留发言人和时间 | **TXT** |
| 给视频配字幕 | **VTT** |
| 用程序处理逐条发言、时间和完整性信息 | **JSON** |

<details>
<summary>没看到工具栏或「已就绪」？文件不完整？</summary>

- 安装后刷新会议页，打开文字记录。检查浏览器是否允许篡改猴运行用户脚本。
- 没出现「已就绪」时，可以先点「导出」。如果出现「滚动采集」，请暂停播放并保持页面在前台，再点击该按钮。旧版页面可能会自动滚动。
- 文件名带 `-unverified` 表示无法核验总数，带 `-partial` 表示只找回了部分内容。需要完整记录时请重试。
- 浏览器提示限制多文件下载时，也可以每次只选一种格式。

![当前版本的浅色和深色工具栏](docs/assets/ui-showcase.png)

</details>

脚本可从微软读取转录数据，文件在你的浏览器中生成，不会上传给 AI 服务。请只保存你有权留存的会议内容。

**后续计划**　音频导出、视频导出和 AI 分析。当前版本仅支持文字记录导出。

[格式示例与技术说明](docs/reference.zh-CN.md) · [版本记录](https://github.com/kongdayan/teams-transcript-exporter/releases) · [反馈问题](https://github.com/kongdayan/teams-transcript-exporter/issues) · [参与贡献](CONTRIBUTING.md) · [MIT 许可证](LICENSE)

由 **wild goose** 独立开发，与微软无隶属关系。
