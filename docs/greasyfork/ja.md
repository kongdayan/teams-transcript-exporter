## Teams Meeting Exporter

**スクロールせずに文字起こしを保存できます。** 対応する SharePoint Stream のページでは動画の再生中に自動で準備します。

1. [Tampermonkey](https://www.tampermonkey.net/) を追加し、このページ上部の「スクリプトをインストール」を押して Tampermonkey で確定します。
2. Teams の会議の要約または Stream の録画ページを再読み込みし、トランスクリプトを開きます。
3. 「準備完了」と表示されたら、メモ用の **TXT**、字幕用の **VTT**、データ処理用の **JSON** から選び、「エクスポート」を押します。複数選択もできます。

「準備完了」が表示されない場合は「エクスポート」をお試しください。「スクロールして収集」が表示されたら、動画を一時停止し、タブを前面に置いて実行します。

![スクロールせずに TXT と VTT を保存](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/demo.gif)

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

ファイルはブラウザー内で生成されます。保存が許可された文字起こしだけを保存してください。音声・動画の書き出しと AI 分析は今後の予定です。

[GitHub](https://github.com/kongdayan/teams-transcript-exporter) · MIT · wild goose · Microsoft とは関係のない独立プロジェクトです。
