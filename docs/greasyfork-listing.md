# Greasy Fork listing copy

## English

### Summary

Export complete Microsoft Teams meeting transcripts as TXT, WebVTT, or JSON when the built-in download option is unavailable. The script uses Teams' native structured transcript when possible and safely falls back to collecting the virtualized transcript list. English and Simplified Chinese UI are included. All processing stays in the browser; there are no analytics or external services.

### Usage

Open a Teams meeting recap, load the Transcript tab, choose a format, and click Export. Use the language button to select Auto, English, or 中文. Reload Teams once after first installation so the script can observe transcript metadata from the beginning of page load.

## 简体中文

### 简介

当 Microsoft Teams 页面没有提供下载按钮时，将完整会议文字记录导出为 TXT、WebVTT 或 JSON。脚本优先使用 Teams 原生结构化记录，并以虚拟列表滚动采集作为安全兜底。界面支持英文和简体中文，所有处理都在浏览器本地完成，不含统计或外部服务。

### 使用方法

打开 Teams 会议回顾并加载“文字记录”选项卡，选择格式后点击“导出”。语言按钮可切换自动、English 和中文。首次安装后请刷新一次 Teams 页面，以便脚本从页面加载开始识别文字记录元数据。

## Publication checklist

- Paste the readable contents of `teams-transcript-export.user.js`; do not minify it.
- Use English as the default listing language and add Simplified Chinese as a localized description.
- Keep the MIT license and all localized metadata fields.
- Link feedback to the GitHub Issues page after the public repository exists.
- Confirm TXT, VTT, and JSON on a non-confidential test meeting.
- Never paste a captured temporary transcript URL into the listing or issue tracker.
