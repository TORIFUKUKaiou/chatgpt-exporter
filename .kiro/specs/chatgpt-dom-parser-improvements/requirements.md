# Requirements Document

## Introduction

ChatGPT DOM Parser の改善により、音声入力を活用した思考整理・記事執筆プロセスにおいて、会話履歴を高品質なマークダウンファイルとしてダウンロードし、Gitで管理できるChrome Extensionの信頼性と品質を向上させる。

**現在の実装状況**: Task 15で性能最適化が完了済み（バッチ処理、メモリ管理、パフォーマンス監視）。本改善では既存の最適化を維持しつつ、DOM構造変更への耐性とテキスト抽出品質を向上させる。

## Requirements

### Requirement 1: DOM構造変更に対する耐性向上（現在の問題解決）

**User Story:** As a ユーザー, I want 現在のガチガチ実装で取りこぼされているテキストが確実に抽出される, so that 会話の内容を完全に保存できる

#### Acceptance Criteria

1. WHEN 現在の `[data-message-author-role]` セレクターが利用できない THEN システム SHALL 代替セレクター戦略を試行する
2. WHEN `.whitespace-pre-wrap` や `.markdown.prose p[data-start]` が見つからない THEN システム SHALL フォールバック戦略でコンテンツを抽出する
3. WHEN 複数のセレクター戦略を試行する THEN システム SHALL 最初に成功したものを使用する
4. WHEN すべてのセレクター戦略が失敗する THEN システム SHALL エラー情報を提供し、ユーザーに状況を通知する
5. WHEN セレクター戦略が成功する THEN システム SHALL どの戦略が使用されたかをログに記録する
6. WHEN 既存のパフォーマンス最適化と統合する THEN システム SHALL ConversationPerformanceMonitor を活用する
7. WHEN 代替戦略を実行する THEN システム SHALL 既存のメモリ管理機能を維持する

### Requirement 2: テキスト抽出の品質向上（取りこぼし防止）

**User Story:** As a ユーザー, I want 現在取りこぼされているテキスト内容が確実に抽出される, so that 情報の欠落なく保存される

#### Acceptance Criteria

1. WHEN 現在の単一抽出方法が失敗する THEN システム SHALL `textContent` → `innerText` → `innerHTML`処理の順でフォールバックする
2. WHEN テキスト抽出を行う THEN システム SHALL HTMLエンティティ（&nbsp;, &amp;など）を適切にデコードする
3. WHEN 改行を含むテキストを抽出する THEN システム SHALL 元の改行構造を保持する
4. WHEN 空白文字を処理する THEN システム SHALL 意図的な空白は保持し、余分な空白は除去する
5. WHEN 引用符で囲まれたテキストを抽出する THEN システム SHALL 不要な引用符を除去する
6. WHEN 現在の実装で空のメッセージが返される THEN システム SHALL 代替抽出方法を試行する
7. WHEN パフォーマンス最適化と競合する THEN システム SHALL 既存のバッチ処理とメモリ管理を維持する
8. WHEN 大量のメッセージを処理する THEN システム SHALL Task 15で実装された性能最適化を保持する

### Requirement 3: マークダウン構造の適切な変換（品質向上）

**User Story:** As a ユーザー, I want ChatGPTの応答に含まれる見出しやリストが適切なマークダウン記法で保存される, so that 後から読みやすく、他のマークダウンツールでも正しく表示される

#### Acceptance Criteria

1. WHEN ChatGPTの応答に `<h1>見出し</h1>` が含まれる THEN システム SHALL それを `# 見出し` に変換する
2. WHEN ChatGPTの応答に `<h2>見出し</h2>` が含まれる THEN システム SHALL それを `## 見出し` に変換する
3. WHEN ChatGPTの応答に `<h3>見出し</h3>` が含まれる THEN システム SHALL それを `### 見出し` に変換する
4. WHEN ChatGPTの応答に `<h4>見出し</h4>` が含まれる THEN システム SHALL それを `#### 見出し` に変換する
5. WHEN ChatGPTの応答に `<h5>見出し</h5>` が含まれる THEN システム SHALL それを `##### 見出し` に変換する
6. WHEN ChatGPTの応答に `<h6>見出し</h6>` が含まれる THEN システム SHALL それを `###### 見出し` に変換する
7. WHEN ChatGPTの応答に `<ol><li>項目1</li><li>項目2</li></ol>` が含まれる THEN システム SHALL それを `1. 項目1\n2. 項目2` に変換する
8. WHEN ChatGPTの応答に `<ul><li>項目</li></ul>` が含まれる THEN システム SHALL それを `- 項目` に変換する
9. WHEN ChatGPTの応答に `<strong>太字</strong>` が含まれる THEN システム SHALL それを `**太字**` に変換する
10. WHEN ChatGPTの応答に `<b>太字</b>` が含まれる THEN システム SHALL それを `**太字**` に変換する
11. WHEN ChatGPTの応答に `<em>斜体</em>` が含まれる THEN システム SHALL それを `*斜体*` に変換する
12. WHEN ChatGPTの応答に `<i>斜体</i>` が含まれる THEN システム SHALL それを `*斜体*` に変換する
13. WHEN ChatGPTの応答に `<code>コード</code>` が含まれる THEN システム SHALL それを `` `コード` `` に変換する
14. WHEN ChatGPTの応答に `<pre><code>コードブロック</code></pre>` が含まれる THEN システム SHALL それを `` ```\nコードブロック\n``` `` に変換する
15. WHEN ChatGPTの応答に `<pre>コードブロック</pre>` が含まれる THEN システム SHALL それを `` ```\nコードブロック\n``` `` に変換する
16. WHEN ChatGPTの応答に `<a href="URL">リンクテキスト</a>` が含まれる THEN システム SHALL それを `[リンクテキスト](URL)` に変換する
17. WHEN ChatGPTの応答に `<blockquote>引用</blockquote>` が含まれる THEN システム SHALL それを `> 引用` に変換する
18. WHEN ChatGPTの応答に `<br>` または `<br/>` が含まれる THEN システム SHALL それを改行文字 `\n` に変換する
19. WHEN 現在のコードブロック抽出と競合する THEN システム SHALL 既存のコードブロック保護機能を維持する
20. WHEN マークダウン変換後にバッククォート数が不足する THEN システム SHALL 動的バッククォート調整機能を使用する
21. WHEN ChatGPTの応答に `<table>` 要素が含まれる THEN システム SHALL それを適切なMarkdownテーブル記法に変換する
22. WHEN テーブルに `<th>` ヘッダー要素が含まれる THEN システム SHALL ヘッダー行として認識し区切り線を生成する
23. WHEN テーブルに `<td>` データ要素が含まれる THEN システム SHALL データ行として適切にフォーマットする
24. WHEN テーブルセル内に特殊文字が含まれる THEN システム SHALL Markdownテーブル記法に適したエスケープ処理を行う
25. WHEN テーブルセル内に改行が含まれる THEN システム SHALL 適切にスペースまたは代替文字に変換する

### Requirement 4: エラーハンドリングとデバッグ支援（保守性向上）

**User Story:** As a 開発者, I want 問題が発生した際に原因を特定できる情報が得られる, so that 迅速に問題を解決できる

#### Acceptance Criteria

1. WHEN セレクター戦略が失敗する THEN システム SHALL どのセレクターが試行されたかをログに記録する
2. WHEN テキスト抽出が失敗する THEN システム SHALL 失敗した要素の情報をログに記録する
3. WHEN 予期しないDOM構造に遭遇する THEN システム SHALL 構造の詳細をログに記録する
4. WHEN 正常に動作する THEN システム SHALL 使用された検出方法を統計情報として提供する
5. WHEN 取りこぼしが発生する THEN システム SHALL どの段階で失敗したかを特定できる情報を提供する

