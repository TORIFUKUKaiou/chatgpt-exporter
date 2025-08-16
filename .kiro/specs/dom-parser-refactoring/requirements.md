# DOM Parser Refactoring - Phase 1: File Splitting

## 🎯 目標

`src/utils/dom-parser.ts` を500行以内の複数ファイルに分割する（単純コピペ作業）

## 📋 作業手順

### Step 1: バックアップとベースファイル作成

1. `src/utils/dom-parser.ts` を `src/utils/dom-parser.ts.backup` にコピー
2. `src/utils/dom/index.ts` に `src/utils/dom-parser.ts` の内容をコピー

### Step 2: ファイル分割（コピペベース）

以下の単位でファイルを分割する：

#### 2.1 型定義とインターフェース

- **ファイル**: `src/utils/dom/types.ts`
- **内容**: 全ての型定義、インターフェース、定数

#### 2.2 セレクター戦略

- **ファイル**: `src/utils/dom/selectors.ts`
- **内容**: セレクター関連の定数、戦略、ヘルパー関数

#### 2.3 要素抽出機能

- **ファイル**: `src/utils/dom/extraction.ts`
- **内容**: `extractUserMessage`, `extractAssistantMessage` 関数

#### 2.4 会話解析機能

- **ファイル**: `src/utils/dom/conversation.ts`
- **内容**: `parseConversation`, `getConversationStats` 関数

#### 2.5 ユーティリティ関数

- **ファイル**: `src/utils/dom/utils.ts`
- **内容**: その他のヘルパー関数、ユーティリティ

### Step 3: インポート調整

- 各ファイルで必要な依存関係をインポート
- `src/utils/dom/index.ts` で全ての機能を再エクスポート
- 既存のインポート文（`from './dom-parser'`）は `from './dom'` に変更

### Step 4: 検証

以下のコマンドが全て成功することを確認：

```bash
npm run type-check
npm run test
npm run build
```

## 🚫 制約事項

### 絶対に変更してはいけないもの

- テストの期待結果
- 関数の動作・ロジック
- 公開API（関数名、引数、戻り値）

### 許可される変更

- ファイル構成
- インポート文
- エクスポート文

## 📁 期待される最終構成

```
src/utils/dom/
├── index.ts          # 全機能の再エクスポート
├── types.ts          # 型定義・インターフェース
├── selectors.ts      # セレクター戦略
├── extraction.ts     # 要素抽出機能
├── conversation.ts   # 会話解析機能
└── utils.ts          # ユーティリティ関数
```

## ✅ 成功基準

- 各ファイルが500行以内 **Option: 既存の実装が長くなっていればそのままコピペでよい。ファイルを分割することに主眼を置く**
- `npm run type-check` が成功
- `npm run test` が成功（全テスト通過）
- `npm run build` が成功
- 既存の機能が完全に保持される

## 📝 注意事項

- この段階ではコード整理・最適化は行わない
- 純粋なファイル分割作業のみ
- 動作確認を最優先とする
