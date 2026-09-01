# Teams 会议文字记录导出器

[English](README.md)

这是一个注重隐私的油猴脚本。当 Microsoft Teams 页面没有提供文字记录下载权限或下载按钮时，它可以把你有权查看的会议文字记录导出到本地。

脚本优先读取 Teams 自己的结构化文字记录，以获得准确的发言人和时间轴；如果原始数据不可用，则自动滚动并收集会议回顾中的虚拟列表。所有处理都在浏览器本地完成，不会上传会议内容。

## 功能

- 一键导出为 **TXT**、**WebVTT** 或 **JSON**
- 支持 Teams 网页和嵌入式 SharePoint 文字记录播放器
- 优先使用原生文字记录数据，虚拟列表滚动作为兜底
- 项目以英文为主要语言，同时支持简体中文界面与文档
- 提供 **自动 / English / 中文** 语言切换，并保存选择
- 支持 Teams ISO 8601 时间偏移，生成准确字幕时间轴
- 无统计、无广告、无外部运行依赖
- 浮动工具栏支持键盘操作和窄屏布局

## 安装与使用

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/) 等用户脚本管理器。
2. 从 [Greasy Fork](https://greasyfork.org/zh-CN/scripts/593870-teams-transcript-exporter) 一键安装，或通过仓库的 [teams-transcript-export.user.js](https://github.com/kongdayan/teams-transcript-exporter/raw/refs/heads/main/teams-transcript-export.user.js) 直接安装。
3. 打开 Teams 会议回顾并进入“文字记录”选项卡。
4. 选择 `TXT`、`VTT` 或 `JSON`，点击“导出”。

脚本只有在检测到文字记录数据或列表后才显示工具栏。如果安装或更新脚本前 Teams 已经打开，请刷新页面一次。

## 自动语言切换

源代码、默认元数据和主 README 使用英文。在“自动”模式下，如果 Teams 文档语言或浏览器首选语言以 `zh` 开头，工具栏使用简体中文；否则使用英文。点击语言按钮可依次切换：

`自动 → English → 中文`

设置由用户脚本管理器保存。它只切换工具栏语言，不会翻译会议文字记录。

## 工作原理

脚本在页面加载早期观察 Teams 已有的文字记录相关 `fetch` 和 XMLHttpRequest 响应。发现临时文字记录地址或原生条目后，优先使用结构化数据。如果没有捕获到该响应，则寻找 Teams 的虚拟滚动列表，逐步滚动、读取可见条目、去重，并在完成后恢复原来的滚动位置。

支持商业版 Teams、美国政府 Teams 子域，以及商业和主权云 SharePoint Online 中的文字记录播放器。Microsoft 可能随时调整内部接口和 DOM；如果某个会议无法使用，请提交 issue，并说明浏览器、Teams 域名和控制台错误。请勿把机密会议记录上传到公开 issue。

## 隐私与权限

- `GM_getValue` / `GM_setValue`：保存语言和导出格式。
- `unsafeWindow`：观察页面本来就会发起的 `fetch` 响应，以识别文字记录元数据。
- 脚本不会把文字记录发送给本项目、GitHub、Greasy Fork 或其他服务。
- 导出文件通过浏览器 Blob API 在本地生成。

请只导出你有权访问和保存的会议内容。本项目与 Microsoft 无隶属关系，也未获得 Microsoft 背书。

## 开发

发布的用户脚本保持可读，不需要构建步骤，也没有运行时依赖。

```bash
npm run verify
```

该命令会执行语法、元数据和单元测试。参与贡献前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 致谢

API 优先的思路参考了 Exis 的 [MS Teams Transcript Downloader Gist](https://gist.github.com/exisz/746cad1c40292c8f9386af7826321856)。该 Gist 未声明软件许可证，因此本项目没有复制其中的源代码。

## 许可证

[MIT](LICENSE) © 2026 Wenyan Kong
