/**
 * Type definitions and interfaces for DOM parsing utilities
 * Extracted from dom/index.ts - exact copy
 */

/**
 * Selector strategy interface for DOM structure change resilience
 * Requirements: 1.1, 1.2
 */
export interface SelectorStrategy {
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

/**
 * Selector result interface for tracking strategy success/failure
 * Requirements: 1.1, 1.2, 1.5
 */
export interface SelectorResult {
  strategy: string;
  elements: NodeListOf<Element> | null;
  success: boolean;
  performanceMetrics: {
    attemptTime: number;
    elementCount: number;
  };
}

/**
 * Text extraction method interface for multiple fallback strategies
 * Requirements: 2.1, 2.6
 */
export interface ExtractionMethod {
  name: string;
  priority: number;
  extract: (element: Element, options?: ExtractionOptions) => string;
  validate: (content: string) => boolean;
}

/**
 * Extraction options for content processing
 * Requirements: 2.1, 2.2, 2.6
 */
export interface ExtractionOptions {
  preserveMarkdown?: boolean;
  cleanupHtml?: boolean;
  decodeEntities?: boolean;
  removeQuotes?: boolean;
  role?: 'user' | 'assistant';
}

/**
 * Extraction result with metadata for debugging and logging
 * Requirements: 2.1, 2.6
 */
export interface ExtractionResult {
  content: string;
  method: string;
  success: boolean;
  metadata: {
    originalLength: number;
    processedLength: number;
    extractionTime: number;
  };
}

/**
 * Markdown conversion rule interface for HTML to Markdown transformation
 * Requirements: 3.1-3.6, 3.19, 3.20, 3.21-3.25
 */
export interface MarkdownConversionRule {
  name: string;
  pattern: RegExp;
  replacement: string | ((match: string, ...groups: string[]) => string);
  priority: number;
}

/**
 * Selector strategy logging interface
 * Requirements: 1.5
 */
export interface SelectorStrategyLog {
  strategyName: string;
  success: boolean;
  elementsFound: number;
  performanceMs: number;
  errors: string[];
  selectors: {
    messageElements: string[];
    userMessages: string[];
    assistantMessages: string[];
  };
}

/**
 * DOM parsing log interface
 * Requirements: 1.5
 */
export interface DOMParsingLog {
  timestamp: string;
  type: 'selector_strategy' | 'content_extraction' | 'parsing_session';
  strategy?: string;
  messageType?: 'user' | 'assistant';
  method?: string;
  success: boolean;
  elementsFound?: number;
  contentLength?: number;
  totalMessages?: number;
  successfulMessages?: number;
  duration?: number;
  errors: string[];
  performanceMetrics: Record<string, number>;
}
