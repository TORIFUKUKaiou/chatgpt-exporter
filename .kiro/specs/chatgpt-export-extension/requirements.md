# Requirements Document

## Introduction

ChatGPT会話エクスポート拡張機能は、chatgpt.comでの会話を構造化された形式（.mdまたは.json）でエクスポートできるChrome拡張機能です。ユーザーは簡単なポップアップインターフェースから会話をダウンロードでき、参加者名をカスタマイズすることができます。

## Requirements

### Requirement 1

**User Story:** ユーザーとして、ChatGPTとの会話をMarkdown形式でエクスポートしたいので、後で参照や共有ができるようにしたい

#### Acceptance Criteria

1. WHEN ユーザーがchatgpt.comでブラウザアクションボタンをクリック THEN システムはポップアップウィンドウを表示する
2. WHEN ユーザーがポップアップの「Export」ボタンをクリック THEN システムは現在の会話をMarkdown形式でダウンロードする
3. WHEN Markdown形式でエクスポート THEN システムは以下の形式で出力する：
   ```
   ## conversations
   
   ### user
   [ユーザーのメッセージ]
   
   ### assistant
   [ChatGPTの返答]
   
   ### user
   [次のユーザーメッセージ]
   ```

   - `user`や`assistant`は、 `data-message-author-role=` に基づく

### Requirement 2

**User Story:** ユーザーとして、ChatGPTとの会話をJSON形式でエクスポートしたいので、プログラムで処理しやすい形式で保存できるようにしたい

#### Acceptance Criteria

1. WHEN ユーザーがポップアップで出力形式を「JSON」に選択 THEN システムはJSON形式でエクスポートする
2. WHEN JSON形式でエクスポート THEN システムは以下の構造で出力する：
   ```json
   {
     "conversations": [
       {
         "role": "user",
         "content": "[ユーザーのメッセージ]",
         "timestamp": "2024-01-01T12:00:00Z"
       },
       {
         "role": "assistant", 
         "content": "[ChatGPTの返答]",
         "timestamp": "2024-01-01T12:01:00Z"
       }
     ],
     "metadata": {
       "exportedAt": "2024-01-01T12:05:00Z",
       "userLabel": "user",
       "assistantLabel": "assistant"
     }
   }
   ```

   **`timestamp` はhtmlから取得不可なら出力する必要はない。**  
   `user`や`assistant`は、 `data-message-author-role=` に基づく  


### Requirement 3

**User Story:** ユーザーとして、出力形式を選択したいので、用途に応じてMarkdownまたはJSONを選べるようにしたい

#### Acceptance Criteria

1. WHEN ユーザーがポップアップを開く THEN システムは出力形式選択オプション（.md/.json）を表示する
2. WHEN 初期状態 THEN システムはデフォルトで「.md」を選択状態にする
3. WHEN ユーザーが出力形式を変更 THEN システムは選択された形式をローカルストレージに保存する
4. WHEN エクスポート実行 THEN システムは選択された形式でファイルを生成する

### Requirement 4

**User Story:** 開発者として、TypeScriptを使用してモダンな拡張機能を構築したいので、型安全性と保守性を確保したい

#### Acceptance Criteria

1. WHEN 拡張機能を開発 THEN システムはTypeScriptで実装される
2. WHEN コードを構築 THEN システムは適切な型定義とインターフェースを使用する
3. WHEN 拡張機能をビルド THEN システムはモダンなビルドツールチェーンを使用する
4. WHEN DOM操作を実行 THEN システムは型安全なDOM操作を行う

### Requirement 5

**User Story:** ユーザーとして、chatgpt.comでのみ拡張機能が動作してほしいので、他のサイトで不要な動作をしないようにしたい

#### Acceptance Criteria

1. WHEN 拡張機能がインストールされる THEN システムはchatgpt.comドメインでのみ動作する
2. WHEN 他のウェブサイトを訪問 THEN システムは拡張機能のコンテンツスクリプトを実行しない
3. WHEN chatgpt.com以外でブラウザアクションボタンをクリック THEN クリックできないようにボタンをdisableしておく。しかしタイミングによってdiableできない場合があるかもしれないので押された場合には、適切なエラーメッセージを表示する。

### Requirement 6

**User Story:** ユーザーとして、この拡張機能は全世界の人類に使ってもらいたいので、ポップアップのメニューやメッセージなどはEnglish表記する。日本語への切り替えは不要。こういうツールはEnglishだけで十分。世界標準。

#### Acceptance Criteria

1. WHEN ユーザーがポップアップを開く THEN システムはポップアップメニューをEnglishで表示する

### Requirement 7

**User Story:** ユーザーとして、ブラウザアクションボタンをクリックしたときに表示されるポップアップに「闘魂」を感じる

#### Acceptance Criteria

1. WHEN ユーザーがchatgpt.comでブラウザアクションボタンをクリック THEN システムはポップアップウィンドウを表示する
2. WHEN ユーザーがポップアップを見る THEN ユーザーはそのポップアップデザインの美しさに感動する。感動のあまりむせびなく。燃える闘魂を感じる。闘魂とは己に打ち克つこと、そして闘いを通じて己の魂を磨いていくことだとおもいます、と発言されたアントニオ猪木さんの言葉がやどるデザインとなっていることに感動する。「たたかい」は誰かを傷つける「戦い」ではなく、あくまでも自分自身との「闘い」。相手は己自身なのだ。山中の賊を破るは易く、心中の賊を破るは難し（王陽明先生）と同じことである。一言でいえば、大山康晴永世名人も好んだ言葉とされる「克己」だ。「闘魂」を感じることで、人は感涙にむせび泣く。そんなポップアップデザインが必須である。闘魂 is not fighting spirit。直訳をしてはいけません。たたかう相手は誰かを傷つける「戦い」ではなく、あくまでも自分自身です。fighting spiritと直訳してはいけません。  

#### デザインを考慮する上でのキーとなる色

**ストロングスタイルを象徴する「黒」。アントニオ猪木さんのパンツ、リングシューズの色は黒だ。**  
**「燃える闘魂」を表す火を連想させる赤**

### HTMLの構造

sample_real.html を参照のこと。  
.gitignore に入れているが、これはGitの管理上のことであり、ツール制作者であるAI IDEは参照すべき情報。  
これをみないとどこからテキストを抜くのかがわからないはずなので参照して良いし、参照すべきファイル。  
生のリアルデータであるため大容量のファイルである。あなたの記憶(Context)がふっとんでしまわぬように最初のほうからちょっとずつ効率的に読むこと。おそらく同じ構造の繰り返しが続いているにすぎないとおもう。ちなみに、（415KB+）あるそうだ。Amazon Q Developer CLIでは「The context window has overflowed, summarizing the history...」が発生した。  
以下の会話部分の構造さえつかめれば良い。

#### user

```
“こんにちは。これはテストです。”
```

#### assistant

```
こんにちは！テスト了解です。<br>
では早速、魂を揺さぶる一言から始めましょう。</p>
<p data-start="39" data-end="88">「少年よ、大志を抱け。されど心中の賊を破るは難し。勇気と挑戦の一歩を踏み出せば、道は必ず拓ける。」</p>
<p data-start="90" data-end="195" data-is-last-node="" data-is-only-node="">さて、ここからはご要望どおり、どんどん背景や具体例を盛り込みつつ、古語や歴史的エピソード、そしてプロレスのレジェンドたちの話も織り交ぜていきますね。長くなっても大丈夫とのことなので、しっかり語っていきましょう。</p>
```


あとは同じ構造の繰り返しのはずである。もしかしたら違うのかもしれないが、まずはその前提で作ることでよい。あれもこれもを最初から求めない。その調整はまた別のSpecで対応したい。将来構想なのである。  
