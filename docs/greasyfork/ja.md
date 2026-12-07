## 概要

組み込みのダウンロードボタンが利用できない場合でも、洗練された **Microsoft Fluent 2** フローティングツールバーから Microsoft Teams および SharePoint Stream 会議のトランスクリプトを **TXT**・**WebVTT**・**JSON** 形式でエクスポートできます。

- **Fluent 2 / Teams デザイン**: 半透明アクリルツールバー、ライト／ダークテーマ自動適応、リアルタイム進捗バー、動画操作を妨げないワンクリック最小化ピルを搭載。
- **6 言語対応**: **English・简体中文・Français・Deutsch・한국어・日本語**を自動検出または 1 クリック切替。
- **100% ローカル処理**: すべての解析とファイル生成はブラウザ内で完結し、会議データが外部送信されることはありません。

## 使い方

1. Microsoft Teams 会議の要約または SharePoint Stream の録画ページを開き、**トランスクリプト**タブを表示します。
2. トランスクリプト検索欄が空であることを確認します。DOM 収集時は動画を一時停止し、タブを前面に保ってください。
3. `TXT`・`VTT`・`JSON` を選択し、**エクスポート**をクリックします。進捗がリアルタイム表示され、いつでもキャンセル可能です。
4. 使わないときは最小化ボタン（`—`）でコンパクトなフローティングアイコンに折りたためます。

## 整合性と出力形式

- Teams のネイティブ構造化データを優先し、利用できない場合は安定した項目 ID（重複発言も保持）・総数と連番の整合性検証・欠落リトライ・スクロール位置復元付きの仮想リスト収集へ自動フォールバックします。
- ページから総数が取得できない場合は、ステータスとファイル名に `unverified` と明記されます。
- **TXT** と **JSON** は会議イベント行を保持し、**VTT** は発言字幕のみを出力します。

## AI 自動インストールとリンク

- [GitHub リポジトリ・リリース](https://github.com/kongdayan/teams-transcript-exporter)
- [AI 自動インストールガイド (`llms.txt`)](https://github.com/kongdayan/teams-transcript-exporter/blob/main/llms.txt)
- [不具合の報告](https://github.com/kongdayan/teams-transcript-exporter/issues)

## 免責事項

アクセスおよび保存の権限がある会議データのみをエクスポートしてください。公開 Issue には機密のトランスクリプト、Cookie、アクセストークン、署名付き URL を絶対に含めないでください。本スクリプトは **wild goose** により [MIT ライセンス](https://github.com/kongdayan/teams-transcript-exporter/blob/main/LICENSE)の下で**現状のまま（AS-IS）**提供されており、Microsoft Corporation とは無関係です。
