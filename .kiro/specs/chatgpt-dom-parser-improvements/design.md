# Design Document

## Overview

ChatGPT DOM Parser の改善により、現在のガチガチ実装で発生しているテキスト取りこぼし問題を解決し、段階的に品質と保守性を向上させる。本設計では、フォールバック戦略、マークダウン変換機能、エラーハンドリングを段階的に実装する。

## Architecture

### Current Architecture Analysis

現在のシステムは以下の構成：
- **Content Script** (`src/content/content.ts`): DOM操作とメッセージパッシング
- **DOM Parser** (`src/utils/dom-parser.ts`): ChatGPTページからの会話抽出
- **Export Utilities** (`src/utils/export.ts`): マークダウン/JSON形式への変換
- **Type Definitions** (`src/types/types.ts`): TypeScript型定義

### Improved Architecture

改善後のアーキテクチャでは、DOM Parserを以下のレイヤーに分離：

```
┌─────────────────────────────────────────┐
│           Content Script                │
│         (content.ts)                    │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│        Enhanced DOM Parser              │
│         (dom-parser.ts)                 │
├─────────────────────────────────────────┤
│  ┌─────────────────────────────────────┐ │
│  │     Selector Strategy Layer         │ │
│  │   - Multi-selector fallback        │ │
│  │   - Heuristic detection            │ │
│  └─────────────────────────────────────┘ │
│  ┌─────────────────────────────────────┐ │
│  │    Content Extraction Layer        │ │
│  │   - Multiple extraction methods    │ │
│  │   - HTML to Markdown conversion    │ │
│  └─────────────────────────────────────┘ │
│  ┌─────────────────────────────────────┐ │
│  │      Error Handling Layer          │ │
│  │   - Detailed logging               │ │
│  │   - Fallback reporting             │ │
│  └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

## Components and Interfaces

### 1. Selector Strategy System

#### Interface: `SelectorStrategy`
```typescript
interface SelectorStrategy {
  name: string;
  selectors: {
    messageElements: string[];
    userMessages: string[];
    assistantMessages: string[];
    userContent: string[];
    assistantContent: string[];
  };
}

interface SelectorResult {
  strategy: string;
  elements: NodeListOf<Element> | null;
  success: boolean;
}
```

#### Implementation: `SelectorStrategyManager`
- 複数のセレクター戦略を順次試行
- 成功した戦略の記録とログ出力
- ブラウザ互換性を考慮した安全な実行

### 2. Content Extraction System

#### Interface: `ExtractionMethod`
```typescript
interface ExtractionMethod {
  name: string;
  extract: (element: Element, preserveMarkdown?: boolean) => string;
  priority: number;
}

interface ExtractionResult {
  content: string;
  method: string;
  success: boolean;
}
```

#### Implementation: `ContentExtractor`
- `textContent` → `innerText` → `innerHTML` の順でフォールバック
- HTMLエンティティのデコード
- 空白文字の適切な処理

### 3. HTML to Markdown Converter

#### Interface: `MarkdownConverter`
```typescript
interface MarkdownConversionRule {
  pattern: RegExp;
  replacement: string | ((match: string, ...groups: string[]) => string);
}

interface MarkdownConverter {
  convert: (html: string) => string;
  addRule: (rule: MarkdownConversionRule) => void;
}
```

#### Implementation: `HTMLToMarkdownConverter`
- 見出し変換: `<h1>` → `#`, `<h2>` → `##`, ..., `<h6>` → `######`
- リスト変換: `<ol>` → `1.`, `<ul>` → `-`
- 強調変換: `<strong>`/`<b>` → `**`, `<em>`/`<i>` → `*`
- コード変換: `<code>` → `` ` ``, `<pre>` → `` ``` ``
- リンク変換: `<a href="URL">テキスト</a>` → `[テキスト](URL)`
- 引用変換: `<blockquote>` → `> `
- 改行変換: `<br>`/`<br/>` → `\n`
- ネストした構造の適切な処理

### 4. Enhanced Error Handling

#### Interface: `ParsingError`
```typescript
interface ParsingError extends Error {
  type: 'SELECTOR_FAILURE' | 'EXTRACTION_FAILURE' | 'CONVERSION_FAILURE';
  details: {
    attemptedStrategies?: string[];
    failedSelectors?: string[];
    elementInfo?: string;
  };
}

interface ParsingLogger {
  logStrategy: (strategy: string, success: boolean) => void;
  logExtraction: (method: string, success: boolean, elementInfo?: string) => void;
  logConversion: (inputLength: number, outputLength: number) => void;
  getReport: () => ParsingReport;
}
```

## Data Models

### Enhanced ConversationMessage
```typescript
interface EnhancedConversationMessage extends ConversationMessage {
  extractionMetadata?: {
    strategy: string;
    method: string;
    originalLength: number;
    processedLength: number;
  };
}
```

### Parsing Statistics
```typescript
interface ParsingStatistics {
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  hasContent: boolean;
  detectionMethod: string;
  strategiesAttempted: string[];
  extractionMethods: string[];
  conversionStats: {
    htmlElements: number;
    markdownElements: number;
  };
}
```

## Error Handling

### 1. Graceful Degradation Strategy

**Level 1: Primary Strategy Failure**
- 現在の `[data-message-author-role]` が失敗
- 代替セレクター戦略に自動フォールバック
- ユーザーには透明（ログのみ記録）

**Level 2: Multiple Strategy Failure**
- 複数のセレクター戦略が失敗
- ヒューリスティック検出を試行
- 部分的な成功でも結果を返す

**Level 3: Complete Failure**
- すべての戦略が失敗
- 詳細なエラー情報をユーザーに提供
- デバッグ用の詳細ログを出力

### 2. Error Recovery Mechanisms

```typescript
class ParsingErrorRecovery {
  static async attemptRecovery(error: ParsingError): Promise<ConversationMessage[]> {
    switch (error.type) {
      case 'SELECTOR_FAILURE':
        return this.tryHeuristicDetection();
      case 'EXTRACTION_FAILURE':
        return this.trySimplifiedExtraction();
      case 'CONVERSION_FAILURE':
        return this.tryPlainTextFallback();
    }
  }
}
```

## Testing Strategy

### 1. Unit Testing

**Selector Strategy Testing**
- 各セレクター戦略の個別テスト
- モックDOM環境での動作確認
- ブラウザ互換性テスト

**Content Extraction Testing**
- 各抽出方法の精度テスト
- HTMLエンティティ処理のテスト
- 空白文字処理のテスト

**Markdown Conversion Testing**
- 18個の変換ルールの正確性テスト（h1-h6, strong/b, em/i, code, pre, a, blockquote, br）
- ネストした構造の処理テスト
- エッジケースの処理テスト
- HTMLエンティティとマークダウンの組み合わせテスト

### 2. Integration Testing

**End-to-End Parsing Testing**
- 実際のChatGPTページでのテスト
- 異なるUI状態でのテスト
- エラー状況での動作テスト

### 3. Performance Testing

**Parsing Performance**
- 大量メッセージでの処理時間測定
- メモリ使用量の監視
- フォールバック戦略のオーバーヘッド測定

## Implementation Phases

### Phase 1: DOM構造変更対応（Requirement 1）
- `SelectorStrategyManager` の実装
- 基本的なフォールバック機能
- ログ機能の追加

### Phase 2: テキスト抽出品質向上（Requirement 2）
- `ContentExtractor` の実装
- 複数抽出方法のフォールバック
- HTMLエンティティ処理の改善

### Phase 3: マークダウン構造変換（Requirement 3）
- `HTMLToMarkdownConverter` の実装
- 18個の変換ルールの実装（見出し6レベル、強調・斜体、コード、リンク、引用、改行）
- ネストした構造の処理
- 変換精度の検証とテスト

### Phase 4: エラーハンドリング強化（Requirement 4）
- `ParsingLogger` の実装
- 詳細なエラー報告
- デバッグ支援機能

## Security Considerations

### 1. DOM Manipulation Safety
- XSS攻撃の防止
- 信頼できないコンテンツの適切な処理
- HTMLサニタイゼーション

### 2. Error Information Exposure
- 機密情報のログ出力防止
- エラーメッセージの適切なフィルタリング
- デバッグ情報の制御

## Performance Considerations

### 1. Selector Performance
- 効率的なセレクター順序の最適化
- DOM クエリの最小化
- キャッシュ機能の活用

### 2. Memory Management
- 大量テキスト処理時のメモリ効率
- 不要なDOM参照の適切な解放
- ガベージコレクション対応

## Backward Compatibility

### 1. API Compatibility
- 既存の `parseConversation()` インターフェースの維持
- 新機能の段階的追加
- 既存コードへの影響最小化

### 2. Settings Migration
- 既存設定の自動移行
- 新機能のデフォルト値設定
- 設定の後方互換性確保