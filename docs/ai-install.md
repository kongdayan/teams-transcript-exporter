# Install Teams Meeting Exporter with a browser agent

Use this guide when the user asks you to install the exporter. Copyable prompts are available in [English](../README.md#install-with-an-ai-agent) and [简体中文](../README.zh-CN.md#让-ai-帮你安装).

## Check the target

Work in the browser profile the user wants to use for Teams. A temporary automation profile cannot verify an installation in that profile. If you cannot access extension controls, guide the user through those steps and report what remains unverified.

| What to check | Expected value |
| --- | --- |
| Project | Teams Meeting Exporter |
| [Greasy Fork listing](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter) | Script 593870 by wild goose |
| Userscript name | Teams Transcript Exporter (Teams 会议文字记录导出器 in Chinese) |
| Namespace | `https://github.com/kongdayan/teams-transcript-exporter` |
| Update host for Greasy Fork installs | `update.greasyfork.org` under `/scripts/593870/` |

The project has a new display name. The original script identity is retained so existing installations can receive updates. Greasy Fork localizes titles in English, Chinese, French, German, Korean and Japanese.

## Install and verify

1. Check whether Tampermonkey is installed and enabled. If missing, use [Tampermonkey's official site](https://www.tampermonkey.net/) to reach the appropriate browser extension store. Start the installation and let the user approve browser prompts. Respect organization policy. If userscripts cannot run, check [Tampermonkey's permission guide](https://www.tampermonkey.net/faq.php?locale=en&q=Q209) for the browser's **Allow User Scripts** setting.
2. Check for an existing copy in the manager. If installed, use its update check. Keep its channel, including an existing GitHub installation. If you find multiple copies, a modified script, a newer local version or the legacy `Teams 回放文字记录导出` under `local.teams-tools`, report the conflict before replacing, disabling or deleting anything.
3. For a new installation, open [Greasy Fork #593870](https://greasyfork.org/en/scripts/593870-teams-transcript-exporter). Confirm the author and number, then choose **Install this script**. Check the name, namespace and version in Tampermonkey against the listing. Stop for unexpected sources or permissions. Complete the native **Install** step with the user's confirmation where required.
4. Reopen the dashboard. Verify one enabled copy and report the browser, manager, installed version, update channel and any pending confirmations. If the version differs from the listing, report the discrepancy. An open installer alone does not confirm success.

Installation ends here. Do not open meeting pages, read transcripts or download meeting files to check installation.

## Troubleshooting

- If a script opens as text, check that Tampermonkey is enabled in this profile and can run userscripts. Reopen the listing after enabling it.
- If the dashboard is inaccessible to the agent, ask the user to check the enabled switch and version. Do not report a verified installation until confirmed.
- For a separate, user-requested functional test, follow the [quick start](../README.md#save-a-transcript) on an authorized recording. A missing **Ready** message on an unsupported layout does not by itself indicate an installation failure.

See [permissions and data handling](reference.md#privacy--permissions) and the [security policy](../SECURITY.md).
