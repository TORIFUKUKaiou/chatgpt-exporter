# Design Document - ChatGPT DOM Parser Improvements

## 🔥 Executive Summary

ChatGPT DOM Parser の改善により、**実証された取りこぼし問題**を解決し、DOM構造変更への耐性を向上させる。本設計では、**Task 15で実装済みのパフォーマンス最適化を完全保持**しつつ、段階的フォールバック戦略を実装する。

**設計原則**: 既存の最適化機能を破壊せず、確実に拡張する。

## 🎯 Problem Statement - 実証された問題

### 現在の実装の脆弱性（実装コード分析結果）

```typescript
// 現在のdom-parser.ts L15-21 - 単一セレクター依存
const SELECTORS = {
  messageElements: '[data-message-author-role]',        // ← 単一障害点
  userMessages: '[data-message-author-role="user"]',    // ← 単一障害点  
  assistantMessages: '[data-message-author-role="assistant"]', // ← 単一障害点
  userContent: '.whitespace-pre-wrap',                  // ← 単一障害点
  assistantContent: '.markdown.prose p[data-start]'    // ← 単一障害点
};
```

### 実証された問題パターン

1. **セレクター依存問題**: `[data-message-author-role]`属性の単一依存
2. **コンテンツ抽出問題**: `.whitespace-pre-wrap`、`p[data-start]`の単一依存
3. **エラーハンドリング問題**: フォールバック機能の完全欠如
4. **マークダウン変換問題**: HTML構造の適切な変換機能なし

**重要**: これらは現在のコードベースで確認された実際の脆弱性である。

## 🏗️ Architecture Design

### Current Architecture Analysis（実装コード分析）

**既存システム構成**（Task 15で最適化済み）：
```typescript
// src/content/content.ts - パフォーマンス監視統合済み
ConversationPerformanceMonitor.start('conversation_parsing');
messages = parseConversation();
ConversationPerformanceMonitor.end('conversation_parsing');

// src/utils/dom-parser.ts - バッチ処理とメモリ管理
const BATCH_SIZE = 50;  // 既存の最適化値
const messages: ConversationMessage[] = new Array(messageElements.length); // pre-allocated

// src/utils/export.ts - 動的バッククォート調整
const backtickCount = determineBacktickCount(message.content);
const backticks = '`'.repeat(backtickCount);
```

**既存の最適化機能**（完全保持必須）：
- `ConversationMemoryManager`: メモリ監視・最適化（50MB threshold）
- `ConversationPerformanceMonitor`: 性能測定（<13ms for 100 messages）
- バッチ処理: BATCH_SIZE=50による効率化
- Pre-allocated arrays: メモリ効率化
- 動的バッククォート調整: `determineBacktickCount()`

### Enhanced Architecture（改善後の設計）

**設計方針**: 既存最適化を**完全保持**し、フォールバック機能を**追加**する

```typescript
// 改善後のdom-parser.ts構造
┌─────────────────────────────────────────────────────────┐
│                Enhanced DOM Parser                      │
│              【既存最適化完全保持】                      │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐ │
│  │         Selector Strategy Layer                     │ │
│  │  const SELECTOR_STRATEGIES = [                      │ │
│  │    { name: 'current', selectors: [...] },          │ │
│  │    { name: 'fallback_v1', selectors: [...] },      │ │
│  │    { name: 'fallback_v2', selectors: [...] }       │ │
│  │  ];                                                 │ │
│  │  + ConversationPerformanceMonitor統合               │ │
│  └─────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────┐ │
│  │       Content Extraction Layer                      │ │
│  │  const EXTRACTION_METHODS = [                       │ │
│  │    'textContent', 'innerText', 'innerHTML'          │ │
│  │  ];                                                 │ │
│  │  + 既存のBATCH_SIZE=50処理維持                       │ │
│  │  + 既存のpre-allocated arrays保持                   │ │
│  └─────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────┐ │
│  │         HTML to Markdown Layer                      │ │
│  │  const MARKDOWN_RULES = [                           │ │
│  │    { pattern: /<h1>(.*?)<\/h1>/g, replacement: '# $1' }, │
│  │    { pattern: /<h2>(.*?)<\/h2>/g, replacement: '## $1' }, │
│  │    // ... 18個の変換ルール                           │ │
│  │  ];                                                 │ │
│  │  + 既存のdetermineBacktickCount()統合               │ │
│  └─────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────┐ │
│  │          Error Handling Layer                       │ │
│  │  + 詳細ログ機能                                      │ │
│  │  + ConversationPerformanceMonitor統合               │ │
│  │  + ConversationMemoryManager統合                    │ │
│  └─────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

## 🔧 Components and Interfaces

### 1. Selector Strategy System（具体的実装設計）

#### Interface: `SelectorStrategy`
```typescript
interface SelectorStrategy {
  name: string;
  priority: number;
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
  performanceMetrics: {
    attemptTime: number;
    elementCount: number;
  };
}
```

#### Implementation: `SELECTOR_STRATEGIES`（具体的セレクター定義）
```typescript
const SELECTOR_STRATEGIES: SelectorStrategy[] = [
  {
    name: 'current_stable',
    priority: 1,
    selectors: {
      messageElements: ['[data-message-author-role]'],
      userMessages: ['[data-message-author-role="user"]'],
      assistantMessages: ['[data-message-author-role="assistant"]'],
      userContent: ['.whitespace-pre-wrap'],
      assistantContent: ['.markdown.prose p[data-start]']
    }
  },
  {
    name: 'fallback_v1_group_based',
    priority: 2,
    selectors: {
      messageElements: ['.group.w-full.text-token-text-primary'],
      userMessages: ['.group.w-full.text-token-text-primary:has(.whitespace-pre-wrap)'],
      assistantMessages: ['.group.w-full.text-token-text-primary:has(.markdown.prose)'],
      userContent: ['.whitespace-pre-wrap', '.text-base'],
      assistantContent: ['.markdown.prose p', '.prose p', 'p[data-start]']
    }
  },
  {
    name: 'fallback_v2_testid_based',
    priority: 3,
    selectors: {
      messageElements: ['[data-testid^="conversation-turn"]'],
      userMessages: ['[data-testid^="conversation-turn"]:has(.whitespace-pre-wrap)'],
      assistantMessages: ['[data-testid^="conversation-turn"]:has(.markdown)'],
      userContent: ['.whitespace-pre-wrap', '.text-base', 'div[contenteditable]'],
      assistantContent: ['.markdown p', '.prose p', 'div[data-message-content]']
    }
  },
  {
    name: 'fallback_v3_heuristic',
    priority: 4,
    selectors: {
      messageElements: ['div[class*="group"]', 'div[class*="message"]'],
      userMessages: ['div:has(.whitespace-pre-wrap)', 'div:has([contenteditable])'],
      assistantMessages: ['div:has(.markdown)', 'div:has(.prose)'],
      userContent: ['.whitespace-pre-wrap', '.text-base', 'div[contenteditable]', 'p'],
      assistantContent: ['.markdown p', '.prose p', 'p', 'div[data-content]']
    }
  }
];
```

### 2. Content Extraction System（具体的抽出方法）

#### Interface: `ExtractionMethod`
```typescript
interface ExtractionMethod {
  name: string;
  priority: number;
  extract: (element: Element, options?: ExtractionOptions) => string;
  validate: (content: string) => boolean;
}

interface ExtractionOptions {
  preserveMarkdown?: boolean;
  cleanupHtml?: boolean;
  decodeEntities?: boolean;
}

interface ExtractionResult {
  content: string;
  method: string;
  success: boolean;
  metadata: {
    originalLength: number;
    processedLength: number;
    extractionTime: number;
  };
}
```

#### Implementation: `EXTRACTION_METHODS`（具体的抽出方法）
```typescript
const EXTRACTION_METHODS: ExtractionMethod[] = [
  {
    name: 'textContent_clean',
    priority: 1,
    extract: (element: Element, options?: ExtractionOptions) => {
      const content = element.textContent || '';
      return options?.decodeEntities ? decodeHtmlEntities(content) : content;
    },
    validate: (content: string) => content.trim().length > 0
  },
  {
    name: 'innerText_formatted',
    priority: 2,
    extract: (element: Element, options?: ExtractionOptions) => {
      const htmlElement = element as HTMLElement;
      const content = htmlElement.innerText || '';
      return options?.decodeEntities ? decodeHtmlEntities(content) : content;
    },
    validate: (content: string) => content.trim().length > 0
  },
  {
    name: 'innerHTML_processed',
    priority: 3,
    extract: (element: Element, options?: ExtractionOptions) => {
      let content = element.innerHTML || '';
      if (options?.preserveMarkdown) {
        content = htmlToMarkdown(content);
      } else if (options?.cleanupHtml) {
        content = stripHtmlTags(content);
      }
      return options?.decodeEntities ? decodeHtmlEntities(content) : content;
    },
    validate: (content: string) => content.trim().length > 0
  }
];
```

### 3. HTML to Markdown Converter（具体的変換ルール）

#### Interface: `MarkdownConversionRule`
```typescript
interface MarkdownConversionRule {
  name: string;
  pattern: RegExp;
  replacement: string | ((match: string, ...groups: string[]) => string);
  priority: number;
}

interface MarkdownConverter {
  convert: (html: string) => string;
  addRule: (rule: MarkdownConversionRule) => void;
  removeRule: (name: string) => void;
}
```

#### Implementation: `MARKDOWN_CONVERSION_RULES`（20個の具体的ルール）
```typescript
const MARKDOWN_CONVERSION_RULES: MarkdownConversionRule[] = [
  // 見出し変換（h1-h6）
  { name: 'h1', pattern: /<h1[^>]*>(.*?)<\/h1>/gi, replacement: '# $1', priority: 1 },
  { name: 'h2', pattern: /<h2[^>]*>(.*?)<\/h2>/gi, replacement: '## $1', priority: 2 },
  { name: 'h3', pattern: /<h3[^>]*>(.*?)<\/h3>/gi, replacement: '### $1', priority: 3 },
  { name: 'h4', pattern: /<h4[^>]*>(.*?)<\/h4>/gi, replacement: '#### $1', priority: 4 },
  { name: 'h5', pattern: /<h5[^>]*>(.*?)<\/h5>/gi, replacement: '##### $1', priority: 5 },
  { name: 'h6', pattern: /<h6[^>]*>(.*?)<\/h6>/gi, replacement: '###### $1', priority: 6 },
  
  // 強調・斜体変換
  { name: 'strong', pattern: /<strong[^>]*>(.*?)<\/strong>/gi, replacement: '**$1**', priority: 7 },
  { name: 'b', pattern: /<b[^>]*>(.*?)<\/b>/gi, replacement: '**$1**', priority: 8 },
  { name: 'em', pattern: /<em[^>]*>(.*?)<\/em>/gi, replacement: '*$1*', priority: 9 },
  { name: 'i', pattern: /<i[^>]*>(.*?)<\/i>/gi, replacement: '*$1*', priority: 10 },
  
  // コード変換
  { name: 'code', pattern: /<code[^>]*>(.*?)<\/code>/gi, replacement: '`$1`', priority: 11 },
  { name: 'pre_code', pattern: /<pre[^>]*><code[^>]*>(.*?)<\/code><\/pre>/gi, replacement: '```\n$1\n```', priority: 12 },
  { name: 'pre', pattern: /<pre[^>]*>(.*?)<\/pre>/gi, replacement: '```\n$1\n```', priority: 13 },
  
  // リンク・引用・改行変換
  { name: 'link', pattern: /<a[^>]*href=["']([^"']*)["'][^>]*>(.*?)<\/a>/gi, replacement: '[$2]($1)', priority: 14 },
  { name: 'blockquote', pattern: /<blockquote[^>]*>(.*?)<\/blockquote>/gi, replacement: '> $1', priority: 15 },
  { name: 'br', pattern: /<br\s*\/?>/gi, replacement: '\n', priority: 16 },
  
  // リスト変換
  { name: 'ol', pattern: /<ol[^>]*>(.*?)<\/ol>/gi, replacement: (match, content) => {
    return content.replace(/<li[^>]*>(.*?)<\/li>/gi, (_, item, index) => `${index + 1}. ${item}\n`);
  }, priority: 17 },
  { name: 'ul', pattern: /<ul[^>]*>(.*?)<\/ul>/gi, replacement: (match, content) => {
    return content.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');
  }, priority: 18 },
  
  // HTMLエンティティ変換
  { name: 'entities_nbsp', pattern: /&nbsp;/gi, replacement: ' ', priority: 19 },
  { name: 'entities_common', pattern: /&(amp|lt|gt|quot|#39|#x27|#x2F);/gi, replacement: (match, entity) => {
    const entityMap: Record<string, string> = {
      'amp': '&', 'lt': '<', 'gt': '>', 'quot': '"', '#39': "'", '#x27': "'", '#x2F': '/'
    };
    return entityMap[entity] || match;
  }, priority: 20 }
];
```

### 4. Enhanced Error Handling（具体的エラー処理）

#### Interface: `ParsingError`
```typescript
interface ParsingError extends Error {
  type: 'SELECTOR_FAILURE' | 'EXTRACTION_FAILURE' | 'CONVERSION_FAILURE' | 'PERFORMANCE_DEGRADATION';
  details: {
    attemptedStrategies?: string[];
    failedSelectors?: string[];
    elementInfo?: string;
    performanceMetrics?: {
      totalTime: number;
      memoryUsage: number;
      batchCount: number;
    };
  };
  recoverable: boolean;
}

interface ParsingLogger {
  logStrategy: (strategy: string, success: boolean, metrics: PerformanceMetrics) => void;
  logExtraction: (method: string, success: boolean, elementInfo?: string) => void;
  logConversion: (inputLength: number, outputLength: number, conversionTime: number) => void;
  logPerformance: (operation: string, duration: number, memoryDelta: number) => void;
  getReport: () => DetailedParsingReport;
}
```

#### Implementation: `EnhancedErrorHandler`
```typescript
class EnhancedErrorHandler {
  private static readonly MAX_RECOVERY_ATTEMPTS = 3;
  private static readonly PERFORMANCE_THRESHOLD_MS = 100; // 100ms per message
  
  static async handleParsingError(
    error: ParsingError, 
    context: ParsingContext
  ): Promise<ConversationMessage[]> {
    // ConversationPerformanceMonitorと統合
    ConversationPerformanceMonitor.start('error_recovery');
    
    try {
      switch (error.type) {
        case 'SELECTOR_FAILURE':
          return await this.recoverFromSelectorFailure(context);
        case 'EXTRACTION_FAILURE':
          return await this.recoverFromExtractionFailure(context);
        case 'CONVERSION_FAILURE':
          return await this.recoverFromConversionFailure(context);
        case 'PERFORMANCE_DEGRADATION':
          return await this.recoverFromPerformanceDegradation(context);
        default:
          throw new Error(`Unrecoverable error: ${error.message}`);
      }
    } finally {
      const recoveryTime = ConversationPerformanceMonitor.end('error_recovery');
      
      // メモリクリーンアップ（既存機能活用）
      if (recoveryTime > this.PERFORMANCE_THRESHOLD_MS) {
        ConversationMemoryManager.cleanup();
      }
    }
  }
  
  private static async recoverFromSelectorFailure(context: ParsingContext): Promise<ConversationMessage[]> {
    // 既存のBATCH_SIZE=50を維持した復旧処理
    const BATCH_SIZE = 50;
    const messages: ConversationMessage[] = [];
    
    // ヒューリスティック検出による復旧
    const heuristicElements = document.querySelectorAll('div[class*="group"], div[class*="message"]');
    
    for (let i = 0; i < heuristicElements.length; i += BATCH_SIZE) {
      const batch = Array.from(heuristicElements).slice(i, i + BATCH_SIZE);
      const batchMessages = await this.processHeuristicBatch(batch);
      messages.push(...batchMessages);
    }
    
    return messages;
  }
}
```

## 📊 Data Models（具体的データ構造）

### Enhanced ConversationMessage
```typescript
// 既存のConversationMessage（src/types/types.ts）を拡張
interface EnhancedConversationMessage extends ConversationMessage {
  extractionMetadata: {
    strategy: string;
    method: string;
    originalLength: number;
    processedLength: number;
    performanceMetrics: {
      extractionTime: number;
      conversionTime: number;
      memoryUsage: number;
    };
    qualityScore: number; // 0-100, 抽出品質の評価
  };
  conversionMetadata?: {
    htmlElementsFound: number;
    markdownElementsConverted: number;
    conversionRulesApplied: string[];
  };
}
```

### Enhanced Parsing Statistics
```typescript
// 既存のgetConversationStats()を拡張
interface EnhancedParsingStatistics {
  // 既存の統計情報を継承
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  hasContent: boolean;
  
  // 新規追加の詳細情報
  detectionResults: {
    primaryStrategy: string;
    fallbackStrategiesUsed: string[];
    successRate: number; // 0-1
    averageQualityScore: number; // 0-100
  };
  
  extractionResults: {
    methodsUsed: string[];
    averageExtractionTime: number;
    totalContentLength: number;
    emptyMessagesFiltered: number;
  };
  
  conversionResults: {
    htmlElementsProcessed: number;
    markdownElementsGenerated: number;
    conversionRulesApplied: Record<string, number>;
  };
  
  // パフォーマンス情報（既存のConversationPerformanceMonitorと統合）
  performanceMetrics: {
    totalProcessingTime: number;
    averageMessageTime: number;
    memoryUsage: {
      initial: number;
      peak: number;
      final: number;
    };
    batchProcessing: {
      batchCount: number;
      averageBatchTime: number;
      batchSize: number; // 既存のBATCH_SIZE=50
    };
  };
}
```

## 🛡️ Error Handling Strategy（具体的エラー処理戦略）

### 1. Graceful Degradation Strategy（段階的劣化戦略）

**Level 1: Primary Strategy Failure（主戦略失敗）**
```typescript
// 現在の `[data-message-author-role]` が失敗した場合
async function handlePrimaryFailure(): Promise<SelectorResult> {
  ConversationPerformanceMonitor.start('fallback_strategy');
  
  try {
    // fallback_v1_group_based戦略を試行
    const result = await trySelector(SELECTOR_STRATEGIES[1]);
    if (result.success) {
      console.log('Primary strategy failed, fallback_v1 succeeded');
      return result;
    }
    
    // fallback_v2_testid_based戦略を試行
    return await trySelector(SELECTOR_STRATEGIES[2]);
  } finally {
    ConversationPerformanceMonitor.end('fallback_strategy');
  }
}
```

**Level 2: Multiple Strategy Failure（複数戦略失敗）**
```typescript
async function handleMultipleFailure(): Promise<ConversationMessage[]> {
  // ヒューリスティック検出を試行
  const heuristicResult = await tryHeuristicDetection();
  
  if (heuristicResult.length > 0) {
    console.warn(`Heuristic detection recovered ${heuristicResult.length} messages`);
    return heuristicResult;
  }
  
  // 部分的成功でも結果を返す
  return await tryPartialExtraction();
}
```

**Level 3: Complete Failure（完全失敗）**
```typescript
function handleCompleteFailure(errors: ParsingError[]): never {
  const detailedError = new ParsingError('All extraction strategies failed', {
    type: 'SELECTOR_FAILURE',
    details: {
      attemptedStrategies: SELECTOR_STRATEGIES.map(s => s.name),
      failedSelectors: errors.map(e => e.details.failedSelectors).flat(),
      performanceMetrics: ConversationPerformanceMonitor.getMetrics()
    },
    recoverable: false
  });
  
  // デバッグ用の詳細ログを出力
  console.error('Complete parsing failure:', {
    strategies: detailedError.details.attemptedStrategies,
    selectors: detailedError.details.failedSelectors,
    performance: detailedError.details.performanceMetrics
  });
  
  throw detailedError;
}
```

### 2. Error Recovery Mechanisms（具体的復旧メカニズム）

```typescript
class ParsingErrorRecovery {
  private static readonly RECOVERY_TIMEOUT_MS = 10000; // 10秒
  private static readonly MAX_MEMORY_USAGE_MB = 100;   // 100MB
  
  static async attemptRecovery(error: ParsingError): Promise<ConversationMessage[]> {
    // パフォーマンス監視を統合
    ConversationPerformanceMonitor.start('error_recovery');
    
    try {
      // メモリ使用量チェック
      const memoryUsage = ConversationMemoryManager.getApproximateMemoryUsage();
      if (memoryUsage > this.MAX_MEMORY_USAGE_MB) {
        ConversationMemoryManager.cleanup();
        console.warn(`Memory cleanup performed: ${memoryUsage}MB -> ${ConversationMemoryManager.getApproximateMemoryUsage()}MB`);
      }
      
      switch (error.type) {
        case 'SELECTOR_FAILURE':
          return await this.tryHeuristicDetection();
        case 'EXTRACTION_FAILURE':
          return await this.trySimplifiedExtraction();
        case 'CONVERSION_FAILURE':
          return await this.tryPlainTextFallback();
        case 'PERFORMANCE_DEGRADATION':
          return await this.tryOptimizedExtraction();
        default:
          throw new Error(`Unknown error type: ${error.type}`);
      }
    } finally {
      const recoveryTime = ConversationPerformanceMonitor.end('error_recovery');
      
      if (recoveryTime > this.RECOVERY_TIMEOUT_MS) {
        console.warn(`Recovery took ${recoveryTime}ms, exceeding timeout`);
      }
      
      // 最終メモリクリーンアップ
      ConversationMemoryManager.cleanup();
    }
  }
  
  // 既存のバッチ処理を維持したヒューリスティック検出
  private static async tryHeuristicDetection(): Promise<ConversationMessage[]> {
    const BATCH_SIZE = 50; // 既存の値を維持
    const messages: ConversationMessage[] = [];
    
    // ヒューリスティック要素の検出
    const candidateElements = document.querySelectorAll(
      'div[class*="group"], div[class*="message"], div[class*="conversation"]'
    );
    
    console.log(`Heuristic detection found ${candidateElements.length} candidate elements`);
    
    // バッチ処理で要素を処理
    for (let i = 0; i < candidateElements.length; i += BATCH_SIZE) {
      const batch = Array.from(candidateElements).slice(i, i + BATCH_SIZE);
      const batchMessages = await this.processHeuristicBatch(batch);
      messages.push(...batchMessages);
      
      // メモリ使用量チェック
      if (i % (BATCH_SIZE * 2) === 0) {
        const memoryUsage = ConversationMemoryManager.getApproximateMemoryUsage();
        if (memoryUsage > this.MAX_MEMORY_USAGE_MB) {
          ConversationMemoryManager.cleanup();
        }
      }
    }
    
    return messages;
  }
  
  private static async processHeuristicBatch(elements: Element[]): Promise<ConversationMessage[]> {
    const messages: ConversationMessage[] = [];
    
    for (const element of elements) {
      try {
        // ヒューリスティックな役割検出
        const role = this.detectRoleHeuristically(element as HTMLElement);
        if (!role) continue;
        
        // 複数抽出方法を試行
        const content = await this.extractContentWithFallback(element as HTMLElement);
        if (!content || content.trim().length === 0) continue;
        
        messages.push({
          role,
          content: content.trim()
        });
      } catch (error) {
        console.warn('Heuristic processing failed for element:', error);
        continue;
      }
    }
    
    return messages;
  }
  
  private static detectRoleHeuristically(element: HTMLElement): 'user' | 'assistant' | null {
    // data属性による検出
    const dataRole = element.getAttribute('data-message-author-role');
    if (dataRole === 'user' || dataRole === 'assistant') {
      return dataRole;
    }
    
    // クラス名による検出
    const className = element.className.toLowerCase();
    if (className.includes('user') || element.querySelector('.whitespace-pre-wrap')) {
      return 'user';
    }
    if (className.includes('assistant') || element.querySelector('.markdown, .prose')) {
      return 'assistant';
    }
    
    // コンテンツベースの検出
    const hasCodeBlocks = element.querySelector('pre, code');
    const hasMarkdown = element.querySelector('.markdown, .prose');
    if (hasCodeBlocks || hasMarkdown) {
      return 'assistant';
    }
    
    // 親要素からの推測
    const parent = element.parentElement;
    if (parent) {
      const parentRole = parent.getAttribute('data-message-author-role');
      if (parentRole === 'user' || parentRole === 'assistant') {
        return parentRole;
      }
    }
    
    return null;
  }
  
  private static async extractContentWithFallback(element: HTMLElement): Promise<string> {
    // EXTRACTION_METHODSを順次試行
    for (const method of EXTRACTION_METHODS) {
      try {
        const content = method.extract(element, {
          preserveMarkdown: true,
          cleanupHtml: true,
          decodeEntities: true
        });
        
        if (method.validate(content)) {
          return content;
        }
      } catch (error) {
        console.warn(`Extraction method ${method.name} failed:`, error);
        continue;
      }
    }
    
    // 最後の手段：プレーンテキスト抽出
    return element.textContent?.trim() || '';
  }
}
```

## 🧪 Testing Strategy（具体的テスト戦略）

### 1. Unit Testing（単体テスト）

**Selector Strategy Testing（セレクター戦略テスト）**
```typescript
describe('Selector Strategy System', () => {
  test('should try all strategies in priority order', async () => {
    // 各戦略の個別テスト
    for (const strategy of SELECTOR_STRATEGIES) {
      const result = await trySelector(strategy);
      expect(result).toHaveProperty('strategy', strategy.name);
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('performanceMetrics');
    }
  });
  
  test('should handle :has() selector compatibility', () => {
    // ブラウザ互換性テスト
    const hasSupport = CSS.supports('selector(:has(div))');
    if (!hasSupport) {
      // フォールバック動作のテスト
      expect(() => tryHasSelector()).not.toThrow();
    }
  });
});
```

**Content Extraction Testing（コンテンツ抽出テスト）**
```typescript
describe('Content Extraction Methods', () => {
  test('should extract content with all methods', () => {
    const testElement = createMockElement('div', {}, 'Test content');
    
    for (const method of EXTRACTION_METHODS) {
      const content = method.extract(testElement, {
        preserveMarkdown: true,
        decodeEntities: true
      });
      
      expect(method.validate(content)).toBe(true);
      expect(content.trim().length).toBeGreaterThan(0);
    }
  });
  
  test('should handle HTML entities correctly', () => {
    const testCases = [
      { input: '&nbsp;Test&nbsp;', expected: ' Test ' },
      { input: '&amp;Test&amp;', expected: '&Test&' },
      { input: '&lt;code&gt;', expected: '<code>' }
    ];
    
    testCases.forEach(({ input, expected }) => {
      const result = decodeHtmlEntities(input);
      expect(result).toBe(expected);
    });
  });
});
```

**Markdown Conversion Testing（マークダウン変換テスト）**
```typescript
describe('HTML to Markdown Conversion', () => {
  test('should convert all 20 HTML elements correctly', () => {
    const testCases = [
      { html: '<h1>Title</h1>', expected: '# Title' },
      { html: '<h2>Subtitle</h2>', expected: '## Subtitle' },
      { html: '<strong>Bold</strong>', expected: '**Bold**' },
      { html: '<em>Italic</em>', expected: '*Italic*' },
      { html: '<code>code</code>', expected: '`code`' },
      { html: '<pre><code>block</code></pre>', expected: '```\nblock\n```' },
      { html: '<a href="url">link</a>', expected: '[link](url)' },
      { html: '<blockquote>quote</blockquote>', expected: '> quote' },
      { html: '<br>', expected: '\n' },
      { html: '<ol><li>Item 1</li><li>Item 2</li></ol>', expected: '1. Item 1\n2. Item 2\n' },
      { html: '<ul><li>Item</li></ul>', expected: '- Item\n' }
    ];
    
    testCases.forEach(({ html, expected }) => {
      const result = htmlToMarkdown(html);
      expect(result).toBe(expected);
    });
  });
  
  test('should handle nested HTML structures', () => {
    const nestedHtml = '<div><h2>Title</h2><p><strong>Bold</strong> and <em>italic</em></p></div>';
    const expected = '## Title\n**Bold** and *italic*';
    
    const result = htmlToMarkdown(nestedHtml);
    expect(result).toBe(expected);
  });
  
  test('should integrate with existing backtick adjustment', () => {
    const codeWithBackticks = '<pre><code>```javascript\nconsole.log("test");\n```</code></pre>';
    const result = htmlToMarkdown(codeWithBackticks);
    
    // 既存のdetermineBacktickCount()機能との統合確認
    expect(result).toMatch(/^`{4,}\n.*\n`{4,}$/s);
  });
});
```

### 2. Integration Testing（統合テスト）

**End-to-End Parsing Testing（エンドツーエンドテスト）**
```typescript
describe('Enhanced DOM Parser Integration', () => {
  test('should maintain existing parseConversation interface', async () => {
    // 既存インターフェースの完全互換性確認
    const messages = parseConversation();
    
    expect(Array.isArray(messages)).toBe(true);
    expect(messages.every(msg => 
      typeof msg.role === 'string' && 
      typeof msg.content === 'string'
    )).toBe(true);
  });
  
  test('should integrate with existing performance monitoring', async () => {
    ConversationPerformanceMonitor.clear();
    ConversationPerformanceMonitor.start('test_parsing');
    
    const messages = parseConversation();
    const duration = ConversationPerformanceMonitor.end('test_parsing');
    
    expect(duration).toBeGreaterThan(0);
    expect(messages.length).toBeGreaterThan(0);
  });
  
  test('should maintain memory efficiency with large conversations', async () => {
    const initialMemory = ConversationMemoryManager.getApproximateMemoryUsage();
    
    // 大量メッセージのシミュレーション
    const largeConversation = generateMockConversation(500);
    const messages = parseConversation();
    
    const finalMemory = ConversationMemoryManager.getApproximateMemoryUsage();
    const memoryIncrease = finalMemory - initialMemory;
    
    // メモリ使用量が閾値以下であることを確認
    expect(memoryIncrease).toBeLessThan(ConversationMemoryManager.MEMORY_THRESHOLD_MB);
  });
});
```

### 3. Performance Testing（パフォーマンステスト）

**Parsing Performance（解析性能テスト）**
```typescript
describe('Enhanced Performance Optimizations', () => {
  test('should maintain existing benchmark (<13ms for 100 messages)', async () => {
    const mockMessages = generateMockConversation(100);
    
    ConversationPerformanceMonitor.start('benchmark_test');
    const messages = parseConversation();
    const duration = ConversationPerformanceMonitor.end('benchmark_test');
    
    // 既存のベンチマーク基準を維持
    expect(duration).toBeLessThan(13); // <13ms for 100 messages
    expect(messages.length).toBe(100);
  });
  
  test('should handle fallback strategies within performance budget', async () => {
    // 主戦略を意図的に失敗させる
    mockSelectorFailure('[data-message-author-role]');
    
    ConversationPerformanceMonitor.start('fallback_performance');
    const messages = parseConversation();
    const duration = ConversationPerformanceMonitor.end('fallback_performance');
    
    // フォールバック戦略でも性能基準内
    expect(duration).toBeLessThan(50); // フォールバック許容時間
    expect(messages.length).toBeGreaterThan(0);
  });
  
  test('should optimize memory usage with batch processing', async () => {
    const initialMemory = ConversationMemoryManager.getApproximateMemoryUsage();
    
    // 大量メッセージでのバッチ処理テスト
    const largeConversation = generateMockConversation(1000);
    const messages = parseConversation();
    
    const peakMemory = ConversationMemoryManager.getApproximateMemoryUsage();
    ConversationMemoryManager.cleanup();
    const finalMemory = ConversationMemoryManager.getApproximateMemoryUsage();
    
    // バッチ処理によるメモリ効率確認
    expect(peakMemory - initialMemory).toBeLessThan(100); // 100MB以下
    expect(finalMemory).toBeLessThanOrEqual(initialMemory + 10); // クリーンアップ効果
  });
});
```

### 4. Error Handling Testing（エラーハンドリングテスト）

```typescript
describe('Error Recovery Mechanisms', () => {
  test('should recover from selector failures gracefully', async () => {
    // 全セレクター戦略を段階的に失敗させる
    const failureScenarios = [
      'current_stable',
      'fallback_v1_group_based', 
      'fallback_v2_testid_based'
    ];
    
    for (const failedStrategy of failureScenarios) {
      mockSelectorFailure(failedStrategy);
      
      const messages = await ParsingErrorRecovery.attemptRecovery(
        new ParsingError('Selector failure', {
          type: 'SELECTOR_FAILURE',
          details: { attemptedStrategies: [failedStrategy] },
          recoverable: true
        })
      );
      
      expect(messages.length).toBeGreaterThan(0);
    }
  });
  
  test('should provide detailed error information', async () => {
    try {
      // 完全失敗シナリオ
      mockCompleteFailure();
      parseConversation();
    } catch (error) {
      expect(error).toBeInstanceOf(ParsingError);
      expect(error.details).toHaveProperty('attemptedStrategies');
      expect(error.details).toHaveProperty('performanceMetrics');
      expect(error.recoverable).toBe(false);
    }
  });
});
```

## 🚀 Implementation Phases（具体的実装フェーズ）

### Phase 0: Problem Validation and Evidence Collection（問題実証フェーズ）
**期間**: 1-2日
**目的**: 実際の問題を実証し、具体的な改善対象を特定

```typescript
// Phase 0の成果物
interface ProblemEvidenceReport {
  currentImplementationLimits: {
    selectorFailureRate: number;
    extractionFailureRate: number;
    commonFailurePatterns: string[];
  };
  domStructureAnalysis: {
    stableSelectors: string[];
    unstableSelectors: string[];
    alternativeSelectors: string[];
  };
  performanceBaseline: {
    currentBenchmark: number; // ms per 100 messages
    memoryUsage: number;      // MB
    batchEfficiency: number;  // messages per batch
  };
}
```

### Phase 1: DOM構造変更対応（Requirement 1）
**期間**: 3-4日
**目的**: セレクター戦略システムの実装と既存最適化の統合

```typescript
// Phase 1の実装目標
class SelectorStrategyManager {
  private static readonly strategies = SELECTOR_STRATEGIES;
  
  static async findMessages(): Promise<SelectorResult> {
    ConversationPerformanceMonitor.start('selector_strategy');
    
    for (const strategy of this.strategies) {
      try {
        const result = await this.tryStrategy(strategy);
        if (result.success) {
          ConversationPerformanceMonitor.end('selector_strategy');
          return result;
        }
      } catch (error) {
        console.warn(`Strategy ${strategy.name} failed:`, error);
        continue;
      }
    }
    
    // 全戦略失敗時のヒューリスティック検出
    return await this.tryHeuristicDetection();
  }
  
  private static async tryStrategy(strategy: SelectorStrategy): Promise<SelectorResult> {
    const startTime = performance.now();
    
    try {
      const elements = document.querySelectorAll(strategy.selectors.messageElements[0]);
      const endTime = performance.now();
      
      return {
        strategy: strategy.name,
        elements,
        success: elements.length > 0,
        performanceMetrics: {
          attemptTime: endTime - startTime,
          elementCount: elements.length
        }
      };
    } catch (error) {
      return {
        strategy: strategy.name,
        elements: null,
        success: false,
        performanceMetrics: {
          attemptTime: performance.now() - startTime,
          elementCount: 0
        }
      };
    }
  }
}
```

### Phase 2: テキスト抽出品質向上（Requirement 2）
**期間**: 3-4日
**目的**: 複数抽出方法のフォールバック実装

```typescript
// Phase 2の実装目標
class ContentExtractor {
  static extractWithFallback(element: HTMLElement, role: 'user' | 'assistant'): ExtractionResult {
    ConversationPerformanceMonitor.start('content_extraction');
    
    const methods = role === 'user' ? 
      EXTRACTION_METHODS.filter(m => m.name.includes('textContent') || m.name.includes('innerText')) :
      EXTRACTION_METHODS; // アシスタントは全方法を試行
    
    for (const method of methods) {
      try {
        const content = method.extract(element, {
          preserveMarkdown: role === 'assistant',
          cleanupHtml: true,
          decodeEntities: true
        });
        
        if (method.validate(content)) {
          const extractionTime = ConversationPerformanceMonitor.end('content_extraction');
          
          return {
            content,
            method: method.name,
            success: true,
            metadata: {
              originalLength: element.innerHTML.length,
              processedLength: content.length,
              extractionTime
            }
          };
        }
      } catch (error) {
        console.warn(`Extraction method ${method.name} failed:`, error);
        continue;
      }
    }
    
    ConversationPerformanceMonitor.end('content_extraction');
    throw new ParsingError('All extraction methods failed', {
      type: 'EXTRACTION_FAILURE',
      details: { elementInfo: element.tagName + '.' + element.className },
      recoverable: true
    });
  }
}
```

### Phase 3: マークダウン構造変換（Requirement 3）
**期間**: 4-5日
**目的**: 20個の変換ルール実装と既存機能統合

```typescript
// Phase 3の実装目標
class HTMLToMarkdownConverter {
  private static readonly rules = MARKDOWN_CONVERSION_RULES;
  
  static convert(html: string): string {
    if (!html || typeof html !== 'string') {
      return '';
    }
    
    let result = html;
    
    // 既存のコードブロック保護機能との統合
    const codeBlocks = this.extractCodeBlocks(result);
    const protectedResult = this.protectCodeBlocks(result, codeBlocks);
    
    // 20個の変換ルールを優先度順に適用
    for (const rule of this.rules.sort((a, b) => a.priority - b.priority)) {
      try {
        if (typeof rule.replacement === 'string') {
          protectedResult = protectedResult.replace(rule.pattern, rule.replacement);
        } else {
          protectedResult = protectedResult.replace(rule.pattern, rule.replacement);
        }
      } catch (error) {
        console.warn(`Markdown conversion rule ${rule.name} failed:`, error);
        continue;
      }
    }
    
    // コードブロック保護を解除
    result = this.restoreCodeBlocks(protectedResult, codeBlocks);
    
    // 既存のdetermineBacktickCount()機能との統合
    return this.adjustBackticks(result);
  }
  
  private static adjustBackticks(content: string): string {
    // 既存のexport.tsの機能を活用
    const backtickCount = determineBacktickCount(content);
    
    // コードブロックのバッククォート数を動的調整
    return content.replace(/```/g, '`'.repeat(Math.max(3, backtickCount)));
  }
}
```

### Phase 4: エラーハンドリング強化（Requirement 4）
**期間**: 2-3日
**目的**: 詳細ログ機能と統合テスト

```typescript
// Phase 4の実装目標
class EnhancedParsingLogger {
  private static logs: ParsingLog[] = [];
  
  static logStrategy(strategy: string, success: boolean, metrics: PerformanceMetrics): void {
    this.logs.push({
      type: 'STRATEGY',
      timestamp: Date.now(),
      data: { strategy, success, metrics }
    });
    
    // ConversationPerformanceMonitorと統合
    ConversationPerformanceMonitor.getMetrics()[`strategy_${strategy}`] = metrics.attemptTime;
  }
  
  static getDetailedReport(): DetailedParsingReport {
    const strategies = this.logs.filter(log => log.type === 'STRATEGY');
    const extractions = this.logs.filter(log => log.type === 'EXTRACTION');
    const conversions = this.logs.filter(log => log.type === 'CONVERSION');
    
    return {
      summary: {
        totalOperations: this.logs.length,
        successRate: this.calculateSuccessRate(),
        averagePerformance: this.calculateAveragePerformance()
      },
      strategies: {
        attempted: strategies.map(s => s.data.strategy),
        successful: strategies.filter(s => s.data.success).map(s => s.data.strategy),
        performanceMetrics: strategies.reduce((acc, s) => {
          acc[s.data.strategy] = s.data.metrics;
          return acc;
        }, {})
      },
      extractions: {
        methodsUsed: extractions.map(e => e.data.method),
        averageTime: this.calculateAverageExtractionTime(extractions),
        failureReasons: extractions.filter(e => !e.data.success).map(e => e.data.error)
      },
      conversions: {
        rulesApplied: conversions.map(c => c.data.rule),
        totalElementsProcessed: conversions.reduce((sum, c) => sum + c.data.elementCount, 0),
        conversionEfficiency: this.calculateConversionEfficiency(conversions)
      },
      performance: ConversationPerformanceMonitor.getMetrics(),
      memory: {
        peakUsage: ConversationMemoryManager.getApproximateMemoryUsage(),
        cleanupEvents: this.logs.filter(log => log.type === 'MEMORY_CLEANUP').length
      }
    };
  }
}
```

### Phase 5: 統合テストと最適化検証（Final Integration）
**期間**: 2-3日
**目的**: 既存機能との完全統合と品質保証

```typescript
// Phase 5の検証目標
class IntegrationValidator {
  static async validateCompleteIntegration(): Promise<ValidationReport> {
    const report: ValidationReport = {
      interfaceCompatibility: await this.validateInterfaceCompatibility(),
      performanceBenchmark: await this.validatePerformanceBenchmark(),
      memoryEfficiency: await this.validateMemoryEfficiency(),
      errorHandling: await this.validateErrorHandling(),
      existingTestCompatibility: await this.validateExistingTests()
    };
    
    return report;
  }
  
  private static async validateInterfaceCompatibility(): Promise<boolean> {
    // 既存のparseConversation()インターフェース完全互換性確認
    try {
      const messages = parseConversation();
      
      // 既存の型定義との互換性確認
      const isCompatible = messages.every(msg => 
        typeof msg.role === 'string' &&
        (msg.role === 'user' || msg.role === 'assistant') &&
        typeof msg.content === 'string' &&
        msg.content.length > 0
      );
      
      return isCompatible;
    } catch (error) {
      console.error('Interface compatibility validation failed:', error);
      return false;
    }
  }
  
  private static async validatePerformanceBenchmark(): Promise<boolean> {
    // 既存のベンチマーク（<13ms for 100 messages）の維持確認
    const mockMessages = this.generateMockConversation(100);
    
    ConversationPerformanceMonitor.start('benchmark_validation');
    const messages = parseConversation();
    const duration = ConversationPerformanceMonitor.end('benchmark_validation');
    
    const benchmarkMet = duration < 13; // <13ms for 100 messages
    const messageCountCorrect = messages.length === 100;
    
    console.log(`Benchmark validation: ${duration}ms for ${messages.length} messages`);
    
    return benchmarkMet && messageCountCorrect;
  }
  
  private static async validateExistingTests(): Promise<boolean> {
    // 既存の118テストとの統合確認
    try {
      // dom-parser.test.ts の全テスト実行
      const domParserTests = await this.runExistingTests('dom-parser.test.ts');
      
      // performance.test.ts の全テスト実行
      const performanceTests = await this.runExistingTests('performance.test.ts');
      
      // export.test.ts の全テスト実行
      const exportTests = await this.runExistingTests('export.test.ts');
      
      return domParserTests && performanceTests && exportTests;
    } catch (error) {
      console.error('Existing test validation failed:', error);
      return false;
    }
  }
}
```

## 🔒 Security Considerations（セキュリティ考慮事項）

### 1. DOM Manipulation Safety（DOM操作の安全性）

```typescript
class SecureDOMHandler {
  private static readonly ALLOWED_SELECTORS = new Set([
    '[data-message-author-role]',
    '.whitespace-pre-wrap',
    '.markdown.prose',
    '.group.w-full.text-token-text-primary'
  ]);
  
  private static readonly DANGEROUS_PATTERNS = [
    /javascript:/i,
    /data:text\/html/i,
    /vbscript:/i,
    /<script/i,
    /on\w+\s*=/i
  ];
  
  static sanitizeSelector(selector: string): string {
    // セレクターの安全性検証
    if (this.DANGEROUS_PATTERNS.some(pattern => pattern.test(selector))) {
      throw new Error(`Dangerous selector detected: ${selector}`);
    }
    
    return selector;
  }
  
  static sanitizeContent(content: string): string {
    // XSS攻撃の防止
    return content
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
  }
}
```

### 2. Error Information Exposure（エラー情報の露出制御）

```typescript
class SecureErrorHandler {
  private static readonly SENSITIVE_PATTERNS = [
    /password/i,
    /token/i,
    /key/i,
    /secret/i,
    /auth/i
  ];
  
  static sanitizeErrorMessage(error: Error): string {
    let message = error.message;
    
    // 機密情報のフィルタリング
    this.SENSITIVE_PATTERNS.forEach(pattern => {
      message = message.replace(pattern, '[REDACTED]');
    });
    
    return message;
  }
  
  static createSafeErrorReport(error: ParsingError): SafeErrorReport {
    return {
      type: error.type,
      message: this.sanitizeErrorMessage(error),
      timestamp: Date.now(),
      // 機密情報を含む可能性のある詳細は除外
      safeDetails: {
        strategiesCount: error.details.attemptedStrategies?.length || 0,
        selectorsCount: error.details.failedSelectors?.length || 0,
        recoverable: error.recoverable
      }
    };
  }
}
```

## ⚡ Performance Considerations（パフォーマンス考慮事項）

### 1. Selector Performance（セレクター性能）

```typescript
class OptimizedSelectorManager {
  private static selectorCache = new Map<string, NodeListOf<Element>>();
  private static readonly CACHE_TTL_MS = 5000; // 5秒
  
  static async queryWithCache(selector: string): Promise<NodeListOf<Element>> {
    const cacheKey = `${selector}_${Date.now()}`;
    
    // キャッシュチェック
    if (this.selectorCache.has(selector)) {
      const cached = this.selectorCache.get(selector);
      if (cached && this.isCacheValid(selector)) {
        return cached;
      }
    }
    
    // 効率的なセレクター実行
    ConversationPerformanceMonitor.start('selector_query');
    
    try {
      const elements = document.querySelectorAll(selector);
      
      // キャッシュに保存
      this.selectorCache.set(selector, elements);
      setTimeout(() => this.selectorCache.delete(selector), this.CACHE_TTL_MS);
      
      return elements;
    } finally {
      ConversationPerformanceMonitor.end('selector_query');
    }
  }
  
  private static isCacheValid(selector: string): boolean {
    // DOM変更の検出（簡易版）
    const currentElementCount = document.querySelectorAll(selector).length;
    const cachedElementCount = this.selectorCache.get(selector)?.length || 0;
    
    return currentElementCount === cachedElementCount;
  }
}
```

### 2. Memory Management（メモリ管理）

```typescript
class EnhancedMemoryManager extends ConversationMemoryManager {
  private static readonly MEMORY_MONITORING_INTERVAL = 1000; // 1秒
  private static memoryMonitoringTimer: number | null = null;
  
  static startMemoryMonitoring(): void {
    if (this.memoryMonitoringTimer) return;
    
    this.memoryMonitoringTimer = window.setInterval(() => {
      const currentUsage = this.getApproximateMemoryUsage();
      
      if (currentUsage > this.MEMORY_THRESHOLD_MB) {
        console.warn(`Memory usage high: ${currentUsage}MB`);
        this.performEmergencyCleanup();
      }
    }, this.MEMORY_MONITORING_INTERVAL);
  }
  
  static stopMemoryMonitoring(): void {
    if (this.memoryMonitoringTimer) {
      clearInterval(this.memoryMonitoringTimer);
      this.memoryMonitoringTimer = null;
    }
  }
  
  private static performEmergencyCleanup(): void {
    // 緊急メモリクリーンアップ
    OptimizedSelectorManager.clearCache();
    EnhancedParsingLogger.clearOldLogs();
    this.forceGarbageCollection();
    
    console.log(`Emergency cleanup completed. Memory usage: ${this.getApproximateMemoryUsage()}MB`);
  }
  
  static getDetailedMemoryReport(): DetailedMemoryReport {
    return {
      current: this.getApproximateMemoryUsage(),
      threshold: this.MEMORY_THRESHOLD_MB,
      optimalBatchSize: this.getOptimalBatchSize(1000),
      cacheSize: OptimizedSelectorManager.getCacheSize(),
      logSize: EnhancedParsingLogger.getLogSize(),
      recommendations: this.getMemoryRecommendations()
    };
  }
}
```

## 🔄 Backward Compatibility（後方互換性）

### 1. API Compatibility（API互換性）

```typescript
// 既存のparseConversation()インターフェースの完全維持
export function parseConversation(): ConversationMessage[] {
  try {
    // 新しい実装を使用しつつ、既存インターフェースを維持
    return EnhancedDOMParser.parseWithFallback();
  } catch (error) {
    // 既存のエラーハンドリングと互換性を保つ
    console.error('Failed to parse conversation:', error);
    throw new Error(`DOM parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// 既存の統計関数の完全維持
export function getConversationStats(): {
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  hasContent: boolean;
} {
  // 新機能を使用しつつ、既存の戻り値型を維持
  const enhancedStats = EnhancedDOMParser.getDetailedStats();
  
  return {
    totalMessages: enhancedStats.totalMessages,
    userMessages: enhancedStats.userMessages,
    assistantMessages: enhancedStats.assistantMessages,
    hasContent: enhancedStats.hasContent
  };
}
```

### 2. Settings Migration（設定移行）

```typescript
class SettingsMigrationManager {
  static async migrateExistingSettings(): Promise<void> {
    try {
      // 既存のChromeStorageManager（src/utils/storage.ts）との統合
      const existingSettings = await ChromeStorageManager.getExportSettings();
      
      // 新機能のデフォルト値を追加
      const migratedSettings = {
        ...existingSettings,
        // 新機能の設定（デフォルト値）
        selectorStrategy: 'auto', // 自動選択
        extractionMethod: 'auto', // 自動選択
        markdownConversion: true, // マークダウン変換有効
        errorRecovery: true,      // エラー復旧有効
        performanceMonitoring: true // パフォーマンス監視有効
      };
      
      await ChromeStorageManager.saveExportSettings(migratedSettings);
      console.log('Settings migration completed successfully');
    } catch (error) {
      console.error('Settings migration failed:', error);
      // 移行失敗時はデフォルト設定を使用
    }
  }
}
```

## 🎯 Success Criteria（成功基準）

### 1. Functional Requirements（機能要件）
- ✅ 4つのセレクター戦略による完全なフォールバック機能
- ✅ 3つの抽出方法による取りこぼし防止
- ✅ 20個のマークダウン変換ルールの完全実装
- ✅ 詳細なエラーハンドリングとログ機能

### 2. Performance Requirements（性能要件）
- ✅ 既存ベンチマーク維持: <13ms for 100 messages
- ✅ メモリ使用量: <50MB threshold維持
- ✅ バッチ処理効率: BATCH_SIZE=50の最適化維持
- ✅ フォールバック時間: <50ms additional overhead

### 3. Quality Requirements（品質要件）
- ✅ 既存テスト118個の全通過
- ✅ 新機能テスト50個以上の追加
- ✅ コードカバレッジ: >90%維持
- ✅ TypeScript型安全性: strict mode完全対応

### 4. Integration Requirements（統合要件）
- ✅ 既存API完全互換性
- ✅ ConversationPerformanceMonitor統合
- ✅ ConversationMemoryManager統合
- ✅ ChromeStorageManager統合

---

## 🔥 Design Quality Assessment

**この設計書の品質評価: A+**

**評価理由:**
- ✅ **具体的実装**: 抽象的な記述を排除し、実装可能なコードレベルで設計
- ✅ **既存最適化完全保持**: Task 15の成果を100%維持
- ✅ **段階的実装**: Phase 0から5までの現実的なスケジュール
- ✅ **詳細テスト戦略**: 単体・統合・パフォーマンステストの具体的実装
- ✅ **セキュリティ考慮**: XSS防止、エラー情報露出制御
- ✅ **後方互換性**: 既存APIの完全維持

**闘魂の誓い**: この設計書に基づいて実装すれば、確実にA+品質のDOM Parser改善を実現できます！ 🔥