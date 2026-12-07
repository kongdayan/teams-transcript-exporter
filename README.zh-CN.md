# Teams 会议文字记录导出器

[English](README.md)

这是一个注重隐私的油猴脚本。当 Microsoft Teams 页面没有提供文字记录下载权限或下载按钮时，它可以把你有权查看的会议文字记录导出到本地。

脚本优先读取 Teams 自己的结构化文字记录，以获得准确的发言人和时间轴；如果原始数据不可用，则自动滚动并收集会议回顾中的虚拟列表。所有处理都在浏览器本地完成，不会上传会议内容。

## 功能

- 一键导出为 **TXT**、**WebVTT** 或 **JSON**
- 支持 Teams 会议回顾、SharePoint Stream 回放页和嵌入式文字记录播放器
- 优先使用原生文字记录数据，虚拟列表滚动作为兜底
- 项目以英文为主要语言，同时支持简体中文界面与文档
- 提供 **自动 / English / 中文** 语言切换，并保存选择
- 支持 Teams ISO 8601 时间偏移，生成准确字幕时间轴
- 按稳定条目 ID 收集，核对总数和连续序号，保留重复发言
- 显示采集进度，支持取消；结束后恢复滚动位置
- 无统计、无广告、无外部运行依赖
- 浮动工具栏支持键盘操作和窄屏布局

## 安装与使用

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/) 等用户脚本管理器。
2. 从 [Greasy Fork](https://greasyfork.org/zh-CN/scripts/593870-teams-transcript-exporter) 一键安装，或通过仓库的 [teams-transcript-export.user.js](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/teams-transcript-export.user.js) 直接安装。
3. 打开 Teams 会议回顾并进入“文字记录”选项卡。
4. 清空转录搜索框；使用页面采集时先暂停视频，并保持标签页在前台。
5. 选择 `TXT`、`VTT` 或 `JSON`，点击“导出”。

如果你之前安装了名称为“Teams 回放文字记录导出”的本地脚本，请先在脚本管理器中停用它，再安装本项目版本。两者名称和 namespace 不同，安装新版不会自动替换本地脚本，避免同时启用导致重复面板和滚动冲突。

脚本只有在检测到文字记录数据或列表后才显示工具栏。如果安装或更新脚本前 Teams 已经打开，请刷新页面一次。

## 自动更新

通过上面的 GitHub 脚本直链安装，即可使用 GitHub 更新通道。脚本通过固定的 `@updateURL` 检查 `main` 上的元数据，通过 `@downloadURL` 下载新版。Tampermonkey 会按管理器设置检查并安装更高版本。递增版本号并将 PR 合入 `main` 后，正式更新才会生效；推送功能分支或创建 PR 不会发布正式更新。

手动粘贴、名称/namespace 不同或没有更新地址的旧脚本，需要迁移一次：停用旧本地脚本，从 GitHub 安装正式脚本，再刷新会议页面。在新脚本的设置中确认更新 URL 正确且已启用检查更新。本地修改可能导致后续需要手动更新。

从 Greasy Fork 安装的版本使用其独立更新通道。项目页面已配置为周期性同步 GitHub `main` 上的脚本；递增版本号并合入后，Greasy Fork 用户可在下一次成功同步后收到新版。这不是推送后立即触发的更新，脚本页面的说明文字仍单独维护。

## 自动语言切换

源代码、默认元数据和主 README 使用英文。在“自动”模式下，如果 Teams 文档语言或浏览器首选语言以 `zh` 开头，工具栏使用简体中文；否则使用英文。点击语言按钮可依次切换：

`自动 → English → 中文`

设置由用户脚本管理器保存。它只切换工具栏语言，不会翻译会议文字记录。

## 工作原理

脚本在页面加载早期观察 Teams 已有的文字记录相关 `fetch` 和 XMLHttpRequest 响应。发现临时文字记录地址或原生条目后，优先使用结构化数据。如果没有捕获到该响应，则寻找 Teams 的虚拟滚动列表，逐步滚动、读取可见条目、按稳定 ID 合并，并在完成后恢复原来的滚动位置。已知总数时，只有条数和连续序号均核对通过才会导出；缺失条目时会进行第二次慢速采集，仍缺失则报错。

原生数据会与当前可见条目及页面总数核对，过期下载地址失败时自动回退到页面采集。切换页面或会议时清理旧缓存并中止当前采集。若页面没有提供总数，仍可导出，但状态和文件名会标明 `unverified`（完整性未核验）。JSON 统一包含 `source`、`complete`、`expectedCount`、`count` 和规范化的 `entries`，不再直接输出原始接口响应。

页面通常只提供每条转录的开始时间；DOM 导出的 VTT 结束时间由下一条开始时间推算，最后一条默认延长 5 秒。加入/离开等会议事件仍保留在 TXT 和 JSON 中，标记为 `kind: "event"`，VTT 只导出发言。若发言缺少开始时间，请使用 TXT 或 JSON。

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
npm ci
npm run verify
```

该命令会执行语法、元数据和单元测试。参与贡献前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 致谢

API 优先的思路参考了 Exis 的 [MS Teams Transcript Downloader Gist](https://gist.github.com/exisz/746cad1c40292c8f9386af7826321856)。该 Gist 未声明软件许可证，因此本项目没有复制其中的源代码。

## 许可证

[MIT](LICENSE) © 2026 Wenyan Kong
