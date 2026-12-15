## Teams Meeting Exporter

**スクロールなしで Teams の文字起こしと SharePoint Stream の録音音声をワンクリック保存。** 必要な項目にチェックを入れて **TXT / VTT / JSON**（話者ごとの分割対応）と **M4A / WAV** 音声をまとめて出力でき、自動検知・手動完了マーク・**AI 用にコピーできる出力履歴テーブルページ**も備えています。

1. [Tampermonkey](https://www.tampermonkey.net/) を追加し、このページ上部の「スクリプトをインストール」を押して Tampermonkey で確定します。
2. Teams の会議の要約または Stream の録画ページを再読み込みし、トランスクリプトを開きます（Stream では一度再生または再読み込みすると音声が準備されます）。
3. **文字起こし** や **音声** をチェックし（行見出しをクリックすると **TXT / VTT / JSON**、**話者ごと**、**M4A / WAV** を設定可能）、下部の **一括出力** ボタンを押します。
4. **自動検知と手動完了マーク**：出力済みの会議では通知を出さず静かに動作します。以前に保存済みの録画は「**すでに保存済み？手動完了にする**」で記録できます。
5. **一覧ページ（`🕒`）**：検索・絞り込み（スクリプト / 手動）、ワンクリックの **AI 用にコピー**（Markdown 表）、**TXT / CSV 出力**に対応しています。

「準備完了」が表示されない場合は「エクスポート」をお試しください。「スクロールして収集」が表示されたら、動画を一時停止し、タブを前面に置いて実行します。

![ライト／ダーク両対応の一括出力パネルと自動検知 UI](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/ui-showcase.png)

![AI 用コピーと TXT / CSV 出力に対応した独立履歴テーブルページ](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/history-table.png)

### ブラウザーを操作できる AI への依頼文

```text
現在のブラウザープロファイルに Teams Meeting Exporter をインストールしてください。
プロジェクトのページは https://github.com/kongdayan/teams-transcript-exporter です。
Tampermonkey がなければ https://www.tampermonkey.net/ から公式拡張機能ストアへ進み、
インストールを開始してください。権限は私が確認します。
https://greasyfork.org/ja/scripts/593870-teams-transcript-exporter を開き、
番号 593870、作者 wild goose、名前「Teams 会議トランスクリプトエクスポーター」を確認してください。
重複を避け、このページからスクリプトを追加し、Tampermonkey でインストールを完了してください。
管理画面で有効なものが 1 つだけか確認し、バージョンを教えてください。
制限がある場合は停止し、会議を開いたり文字起こしをダウンロードしたりしないでください。
```

ファイルと履歴メタデータはすべてブラウザー内でローカル生成されます。保存が許可された会議内容だけを保存してください。動画の書き出しと組み込み AI 分析は今後の予定です。

[GitHub](https://github.com/kongdayan/teams-transcript-exporter) · MIT · wild goose · Microsoft とは関係のない独立プロジェクトです。
