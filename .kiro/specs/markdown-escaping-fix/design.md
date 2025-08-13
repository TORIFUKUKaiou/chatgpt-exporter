# Markdown Export Escaping Fix - Design Document

## 設計概要

ChatGPT Export ExtensionのMarkdown出力において、ユーザーコンテンツに含まれるMarkdown記法をエスケープするため、**コードブロック方式**を採用します。基本的に4個のバッククォート（````）を使用し、特殊ケースでは動的に個数を調整する柔軟なアプローチを実装します。

## 採用する解決方法

### 選択案: コードブロック方式（案1）+ 動的調整

**基本方針**: ユーザーの全メッセージ内容を4個のバッククォートで囲むコードブロックとして出力

**出力形式**:
```markdown
## conversations

### user
````
ユーザーのメッセージ内容
（どんなMarkdown記法が含まれても安全）
````

### assistant
````
アシスタントの返答内容
（どんなMarkdown記法が含まれても安全）
````
```

## 技術設計

### 1. バッククォート個数決定アルゴリズム

#### 基本ルール
- **デフォルト**: 4個のバッククォート（````）を使用
- **衝突検出**: コンテンツ内に4個以上の連続バッククォートがある場合、動的調整

#### 動的調整ロジック
```typescript
function determineBacktickCount(content: string): number {
  // コンテンツ内の最大連続バッククォート数を検出
  const maxConsecutiveBackticks = findMaxConsecutiveBackticks(content);
  
  // 最大数 + 1個を使用（最低4個）
  return Math.max(4, maxConsecutiveBackticks + 1);
}
```

#### 実装例
```typescript
function findMaxConsecutiveBackticks(content: string): number {
  const matches = content.match(/`+/g) || [];
  return Math.max(0, ...matches.map(match => match.length));
}
```

### 2. 出力フォーマット関数の設計

#### 新しいexportToMarkdown()の構造
```typescript
export function exportToMarkdown(messages: ConversationMessage[]): string {
  if (!messages || messages.length === 0) {
    return '';
  }

  const markdownParts: string[] = [];
  
  // メインヘッダー
  markdownParts.push('## conversations');
  markdownParts.push('');

  for (const message of messages) {
    // ロールヘッダー
    markdownParts.push(`### ${message.role}`);
    
    // コンテンツをコードブロックで囲む
    const backtickCount = determineBacktickCount(message.content);
    const backticks = '`'.repeat(backtickCount);
    
    markdownParts.push(backticks);
    markdownParts.push(message.content);
    markdownParts.push(backticks);
    markdownParts.push('');
  }

  return markdownParts.slice(0, -1).join('\n');
}
```

### 3. エッジケース処理

#### ケース1: 通常のコンテンツ
**入力**: `"Hello # World"`
**出力**:
```markdown
### user
````
Hello # World
````
```

#### ケース2: 3個バッククォートを含むコンテンツ
**入力**: 
```
```javascript
console.log("hello");
```
```
**出力**:
```markdown
### user
````
```javascript
console.log("hello");
```
````
```

#### ケース3: 4個バッククォートを含むコンテンツ
**入力**: `"````markdown\n# Title\n````"`
**出力**:
```markdown
### user
`````
````markdown
# Title
````
`````
```

### 4. パフォーマンス考慮

#### 最適化ポイント
1. **正規表現の効率化**: バッククォート検出の最適化
2. **キャッシュ**: 同一コンテンツの重複処理回避（必要に応じて）
3. **メモリ使用量**: 大量メッセージ処理時の配慮

#### 計算量
- **時間計算量**: O(n×m) （n=メッセージ数、m=平均メッセージ長）
- **空間計算量**: O(n×m) （出力文字列のサイズ）

## 実装対象ファイル

### 変更が必要なファイル
1. **src/utils/export.ts**
   - `exportToMarkdown()` 関数の完全書き換え
   - ヘルパー関数の追加

### 変更が不要なファイル
- **src/utils/export.ts** の `exportToJSON()` → 問題なし、変更不要
- **src/popup/popup.ts** → インターフェース変更なし
- **manifest.json** → 権限変更なし

## テストケース設計

### 必須テストケース
1. **基本機能**: 通常のテキストが正しくエスケープされる
2. **ヘッダー衝突**: `#` から始まる行が安全に処理される
3. **コードブロック衝突**: 3個バッククォートが含まれても正常動作
4. **特殊ケース**: 4個以上のバッククォートが動的調整される
5. **空コンテンツ**: 空文字列やnullの適切な処理
6. **大量データ**: 長いメッセージの処理性能

### テストデータ例
```typescript
const testCases = [
  {
    input: "# これは見出しです",
    expected: "````\n# これは見出しです\n````"
  },
  {
    input: "```javascript\nconsole.log('test');\n```",
    expected: "````\n```javascript\nconsole.log('test');\n```\n````"
  },
  {
    input: "````special case````",
    expected: "`````\n````special case````\n`````"
  }
];
```

## 後方互換性

### 影響範囲
- **出力形式の変更**: 既存のMarkdownファイルとは異なる形式
- **機能的互換性**: エクスポート機能自体は同じインターフェース
- **設定互換性**: ユーザー設定に影響なし

### 移行戦略
1. **段階的展開**: 新機能として追加（必要に応じて）
2. **ドキュメント更新**: 新しい出力形式の説明
3. **ユーザー通知**: 変更内容の周知（必要に応じて）

## セキュリティ考慮事項

### 解決される脆弱性
1. **構造破綻攻撃**: Markdownヘッダーによる文書構造の破壊
2. **表示崩れ**: 意図しないMarkdown記法の実行
3. **可読性低下**: エクスポートファイルの構造混乱

### 新たなリスク
- **なし**: コードブロック方式は安全性を向上させるのみ

## 実装優先度

### Phase 1: 基本実装
1. `determineBacktickCount()` 関数の実装
2. `exportToMarkdown()` 関数の書き換え
3. 基本テストケースの実装

### Phase 2: 最適化
1. パフォーマンス最適化
2. エッジケース対応の強化
3. 包括的テストの追加

## 成功基準

1. ✅ どんなMarkdown記法を含む会話でも安全にエクスポート
2. ✅ 文書の階層構造（## conversations → ### user/assistant）が維持
3. ✅ ユーザーの元の入力内容が正確に表示（コードブロック内で）
4. ✅ 既存のJSON出力機能に影響なし
5. ✅ パフォーマンスの大幅な劣化なし

---

*Design Document Version: 1.0*
*Created: 2025-08-13T10:28:34.604Z*
*Approved Method: コードブロック方式 + 動的バッククォート調整*
