# DOM Parser Refactoring Design Document

## 🏗️ Architecture Overview

Transform the monolithic `dom-parser.ts` (5,511 lines) into a modular, world-class architecture following the **Toukon** philosophy of excellence and continuous improvement.

## 📁 New Directory Structure

```
src/utils/dom/
├── core/                          # Core DOM interaction logic
│   ├── selector-strategies.ts     # Selector strategy system (~400 lines)
│   ├── element-extraction.ts      # Element extraction utilities (~450 lines)
│   ├── role-detection.ts          # Message role detection (~350 lines)
│   └── types.ts                   # Core type definitions (~100 lines)
├── processing/                    # Text and content processing
│   ├── text-processing.ts         # Text cleanup and processing (~500 lines)
│   ├── markdown-conversion.ts     # HTML to Markdown conversion (~400 lines)
│   ├── whitespace-handling.ts     # Whitespace and line break processing (~300 lines)
│   └── quote-processing.ts        # Quote normalization and processing (~250 lines)
├── conversation/                  # Conversation-level operations
│   ├── message-parsing.ts         # Individual message parsing (~400 lines)
│   ├── conversation-builder.ts    # Full conversation assembly (~350 lines)
│   ├── validation.ts              # Message and conversation validation (~200 lines)
│   └── stats.ts                   # Conversation statistics (~150 lines)
├── performance/                   # Performance monitoring and logging
│   ├── monitoring.ts              # Performance metrics collection (~250 lines)
│   ├── logging.ts                 # Debug logging and error reporting (~200 lines)
│   └── benchmarks.ts              # Performance benchmarking (~150 lines)
└── index.ts                       # Public API exports (~100 lines)
```

## 🔧 Module Design Specifications

### Core Modules (`src/utils/dom/core/`)

#### `selector-strategies.ts`
**Responsibility**: Manage selector strategies and fallback mechanisms
```typescript
// Public Interface
export interface SelectorStrategy {
  name: string;
  selectors: SelectorConfig;
  priority: number;
}

export interface SelectorResult {
  success: boolean;
  elements: Element[];
  strategy: string;
  performance: PerformanceMetrics;
}

// Key Functions
export function tryAllSelectorStrategies(context?: Document | Element): SelectorResult;
export function trySelector(strategy: SelectorStrategy, context?: Document | Element): SelectorResult;
export function validateSelectorStrategy(strategy: SelectorStrategy): boolean;
```

#### `element-extraction.ts`
**Responsibility**: Low-level element extraction and DOM manipulation
```typescript
// Public Interface
export interface ExtractionOptions {
  preserveMarkdown?: boolean;
  decodeEntities?: boolean;
  cleanupHtml?: boolean;
  role?: 'user' | 'assistant';
}

// Key Functions
export function extractTextContent(element: Element, options?: ExtractionOptions): string;
export function extractFromContentElements(elements: Element[], options?: ExtractionOptions): string;
export function trySelectors(selectors: string[], context?: Document | Element): Element | null;
export function trySelectorsAll(selectors: string[], context?: Document | Element): NodeListOf<Element> | null;
```

#### `role-detection.ts`
**Responsibility**: Detect message roles (user/assistant) from DOM elements
```typescript
// Public Interface
export type MessageRole = 'user' | 'assistant' | null;

export interface RoleDetectionResult {
  role: MessageRole;
  confidence: number;
  method: string;
  fallbacksUsed: string[];
}

// Key Functions
export function extractMessageRole(element: HTMLElement): MessageRole;
export function detectRoleHeuristically(element: HTMLElement): MessageRole;
export function extractRoleFromParent(element: HTMLElement): MessageRole;
export function detectRoleByPosition(element: HTMLElement): MessageRole;
```

### Processing Modules (`src/utils/dom/processing/`)

#### `text-processing.ts`
**Responsibility**: Core text processing, cleanup, and normalization
```typescript
// Public Interface
export interface TextProcessingOptions {
  decodeEntities?: boolean;
  normalizeWhitespace?: boolean;
  processQuotes?: boolean;
  role?: 'user' | 'assistant';
}

// Key Functions
export function cleanupText(text: string, options?: TextProcessingOptions): string;
export function decodeHtmlEntities(text: string): string;
export function enhancedTextCleanup(text: string, options?: TextProcessingOptions): string;
export function aggressiveTextCleanup(text: string): string;
```

#### `markdown-conversion.ts`
**Responsibility**: HTML to Markdown conversion with 20+ rules
```typescript
// Public Interface
export interface MarkdownConversionOptions {
  preserveCodeBlocks?: boolean;
  useExistingBacktickHandling?: boolean;
  enableTableConversion?: boolean;
  chatgptContext?: boolean;
}

export interface MarkdownConversionRule {
  name: string;
  pattern: RegExp;
  replacement: string | ((match: string, ...args: any[]) => string);
  priority: number;
}

// Key Functions
export function htmlToMarkdown(html: string, options?: MarkdownConversionOptions): string;
export function convertTablesToMarkdown(html: string): string;
export function processNestedLists(markdown: string): string;
export function preprocessNestedStrongTags(html: string): string;
```

#### `whitespace-handling.ts`
**Responsibility**: Whitespace normalization and line break processing
```typescript
// Public Interface
export interface WhitespaceOptions {
  preserveIntentionalBreaks?: boolean;
  normalizeSpaces?: boolean;
  contentType?: 'user' | 'assistant' | 'generic';
}

// Key Functions
export function processWhitespaceAndLineBreaks(text: string, options?: WhitespaceOptions): string;
export function normalizeLineBreaks(text: string): string;
export function convertHtmlLineBreaks(text: string): string;
export function preserveIntentionalLineBreaks(text: string, options?: WhitespaceOptions): string;
export function enhancedWhitespaceProcessing(text: string, contentType: WhitespaceOptions): string;
```

### Conversation Modules (`src/utils/dom/conversation/`)

#### `message-parsing.ts`
**Responsibility**: Parse individual messages (user and assistant)
```typescript
// Public Interface
export interface MessageExtractionResult {
  content: string;
  role: MessageRole;
  id?: string;
  timestamp?: string;
  extractionMethod: string;
  performance: PerformanceMetrics;
}

// Key Functions
export function extractUserMessage(element: HTMLElement): string;
export function extractAssistantMessage(element: HTMLElement): string;
export function extractUserMessageWithFallback(element: HTMLElement): string;
export function extractAssistantMessageWithFallback(element: HTMLElement): string;
export function extractMessageId(element: HTMLElement): string | null;
```

#### `conversation-builder.ts`
**Responsibility**: Build complete conversations from parsed messages
```typescript
// Public Interface
export interface ConversationBuildOptions {
  batchSize?: number;
  validateMessages?: boolean;
  includeMetadata?: boolean;
}

// Key Functions
export function parseConversation(options?: ConversationBuildOptions): ConversationMessage[];
export function parseConversationWithFallback(options?: ConversationBuildOptions): ConversationMessage[];
export function validateChatGPTPage(): boolean;
export function isConversationLoaded(): boolean;
```

### Performance Modules (`src/utils/dom/performance/`)

#### `monitoring.ts`
**Responsibility**: Performance metrics collection and monitoring
```typescript
// Public Interface
export interface PerformanceMetrics {
  startTime: number;
  endTime?: number;
  duration?: number;
  memoryUsage?: number;
  operationType: string;
}

// Key Functions
export function startPerformanceMonitoring(operation: string): string;
export function endPerformanceMonitoring(operationId: string): PerformanceMetrics;
export function getPerformanceReport(): PerformanceReport;
export function resetPerformanceMetrics(): void;
```

## 🔄 Migration Strategy

### Phase 1: Core Infrastructure
1. Create new directory structure
2. Extract type definitions to `core/types.ts`
3. Set up module exports in `index.ts`
4. Establish testing framework for modules

### Phase 2: Core Modules
1. Extract selector strategies → `core/selector-strategies.ts`
2. Extract element extraction → `core/element-extraction.ts`
3. Extract role detection → `core/role-detection.ts`

### Phase 3: Processing Modules
1. Extract text processing → `processing/text-processing.ts`
2. Extract markdown conversion → `processing/markdown-conversion.ts`
3. Extract whitespace handling → `processing/whitespace-handling.ts`

### Phase 4: Conversation Modules
1. Extract message parsing → `conversation/message-parsing.ts`
2. Extract conversation building → `conversation/conversation-builder.ts`
3. Extract validation → `conversation/validation.ts`

### Phase 5: Performance Modules
1. Extract monitoring → `performance/monitoring.ts`
2. Extract logging → `performance/logging.ts`
3. Extract benchmarking → `performance/benchmarks.ts`

### Phase 6: Integration and Cleanup
1. Update all imports throughout codebase
2. Remove original `dom-parser.ts`
3. Update documentation and examples

## 🔗 Dependency Management

### Inter-Module Dependencies
```
core/selector-strategies.ts
├── depends on: core/types.ts
└── used by: conversation/message-parsing.ts

core/element-extraction.ts
├── depends on: core/types.ts, processing/text-processing.ts
└── used by: conversation/message-parsing.ts

processing/markdown-conversion.ts
├── depends on: core/types.ts
└── used by: core/element-extraction.ts

conversation/message-parsing.ts
├── depends on: core/*, processing/*
└── used by: conversation/conversation-builder.ts
```

### External Dependencies
- No new npm packages required
- Maintain compatibility with existing Chrome extension APIs
- Preserve integration with `export.ts` and other utilities

## 📊 Quality Metrics

### File Size Targets
- **Maximum per module**: 500 lines
- **Typical range**: 200-400 lines
- **Total reduction**: 5,511 → ~3,500 lines (distributed)

### Complexity Metrics
- **Cyclomatic complexity**: ≤ 10 per function
- **Cognitive complexity**: ≤ 15 per function
- **Function length**: ≤ 50 lines per function

### Interface Design
- **Clear separation of concerns**: Each module has single responsibility
- **Minimal coupling**: Modules interact through well-defined interfaces
- **High cohesion**: Related functionality grouped together
- **Testability**: Each module independently testable

## 🔒 Backward Compatibility

### Public API Preservation
The `index.ts` file will re-export all current public functions:
```typescript
// Maintain exact same public interface
export {
  extractUserMessage,
  extractAssistantMessage,
  parseConversation,
  getConversationStats,
  // ... all other current exports
} from './conversation/message-parsing';

// Ensure no breaking changes to function signatures
```

### Import Path Migration
```typescript
// Before (current)
import { extractUserMessage } from '../utils/dom-parser';

// After (new structure)
import { extractUserMessage } from '../utils/dom';
// OR maintain compatibility
import { extractUserMessage } from '../utils/dom-parser'; // via index.ts
```

## 🎯 Success Validation

### Automated Validation
- ✅ `npm run type-check` passes
- ✅ `npm run test` passes (all 300+ tests)
- ✅ `npm run build` succeeds
- ✅ Bundle size analysis shows no significant increase

### Manual Validation
- ✅ Chrome extension loads successfully
- ✅ ChatGPT conversation parsing works correctly
- ✅ Export functionality (Markdown/JSON) operates normally
- ✅ Performance benchmarks meet or exceed current metrics

### Code Quality Validation
- ✅ Each module ≤ 500 lines
- ✅ Clear separation of concerns achieved
- ✅ Dependency graph is acyclic and minimal
- ✅ Documentation updated for all modules

---

**This design transforms the monolithic dom-parser.ts into a world-class, maintainable architecture that embodies the Toukon philosophy of excellence and continuous improvement.** 🔥
