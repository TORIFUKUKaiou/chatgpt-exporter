/**
 * DOM parsing utilities for extracting ChatGPT conversation data
 * Based on the actual ChatGPT HTML structure analysis
 * Enhanced with selector strategy system for DOM structure change resilience
 */

import { ConversationMessage } from '../types/types';
import { findMaxConsecutiveBackticks } from './export';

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
 * Multiple selector strategies for DOM structure change resilience
 * Extends existing SELECTORS constant with fallback strategies
 * Requirements: 1.1, 1.2, 1.3
 */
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
      messageElements: [
        '[data-message-id]',
        '.group.w-full',
        '.flex.flex-col.items-start'
      ],
      userMessages: [
        '[data-message-author-role="user"]',
        '.group:has([data-testid="user-message"])',
        '.flex.flex-col.items-end'
      ],
      assistantMessages: [
        '[data-message-author-role="assistant"]',
        '.group:has([data-testid="bot-message"])',
        '.flex.flex-col.items-start'
      ],
      userContent: [
        '.whitespace-pre-wrap',
        '[data-testid="user-message"] .text-base',
        '.prose .whitespace-pre-wrap'
      ],
      assistantContent: [
        '.markdown.prose p[data-start]',
        '[data-testid="bot-message"] .markdown',
        '.prose .markdown p'
      ]
    }
  },
  {
    name: 'fallback_v2_testid_based',
    priority: 3,
    selectors: {
      messageElements: [
        '[data-testid*="message"]',
        '.conversation-turn',
        '.message-container'
      ],
      userMessages: [
        '[data-testid="user-message"]',
        '[data-testid*="user"]',
        '.user-message'
      ],
      assistantMessages: [
        '[data-testid="bot-message"]',
        '[data-testid*="assistant"]',
        '.assistant-message'
      ],
      userContent: [
        '[data-testid="user-message"] .text-base',
        '.user-content',
        '.message-content .whitespace-pre-wrap'
      ],
      assistantContent: [
        '[data-testid="bot-message"] .markdown',
        '.assistant-content .markdown',
        '.message-content .prose'
      ]
    }
  },
  {
    name: 'fallback_v3_heuristic',
    priority: 4,
    selectors: {
      messageElements: [
        '.group',
        '.flex.flex-col',
        'div[class*="message"]'
      ],
      userMessages: [
        '.flex.flex-col.items-end',
        '.text-right',
        'div:has(.whitespace-pre-wrap)'
      ],
      assistantMessages: [
        '.flex.flex-col.items-start',
        '.text-left',
        'div:has(.markdown.prose)'
      ],
      userContent: [
        '.whitespace-pre-wrap',
        '.text-base',
        'pre'
      ],
      assistantContent: [
        '.markdown.prose',
        '.prose',
        '.markdown'
      ]
    }
  }
];

/**
 * Legacy DOM selectors for ChatGPT conversation elements
 * Maintained for backward compatibility with existing code
 * @deprecated Use SELECTOR_STRATEGIES for new implementations
 */
const SELECTORS = {
  // Primary selectors - CONFIRMED WORKING from actual HTML
  messageElements: '[data-message-author-role]',
  userMessages: '[data-message-author-role="user"]',
  assistantMessages: '[data-message-author-role="assistant"]',

  // Content extraction selectors
  userContent: '.whitespace-pre-wrap',
  assistantContent: '.markdown.prose p[data-start]',
  markdownContainer: '.markdown.prose'
} as const;

/**
 * Try multiple selectors in sequence until one succeeds
 * Requirements: 1.1, 1.2, 1.3
 */
export function trySelectors(selectors: string[], context: Document | Element = document): Element | null {
  for (const selector of selectors) {
    try {
      // Handle :has() selector compatibility for older browsers
      if (selector.includes(':has(') && !CSS.supports('selector(:has(div))')) {
        console.warn(`Skipping :has() selector due to browser incompatibility: ${selector}`);
        continue;
      }

      const element = context.querySelector(selector);
      if (element) {
        return element;
      }
    } catch (error) {
      console.warn(`Selector failed: ${selector}`, error);
      continue;
    }
  }
  return null;
}

/**
 * Try multiple selectors for NodeList collection
 * Requirements: 1.1, 1.2, 1.3
 */
export function trySelectorsAll(selectors: string[], context: Document | Element = document): NodeListOf<Element> | null {
  for (const selector of selectors) {
    try {
      // Handle :has() selector compatibility for older browsers
      if (selector.includes(':has(') && !CSS.supports('selector(:has(div))')) {
        console.warn(`Skipping :has() selector due to browser incompatibility: ${selector}`);
        continue;
      }

      const elements = context.querySelectorAll(selector);
      if (elements.length > 0) {
        return elements;
      }
    } catch (error) {
      console.warn(`Selector failed: ${selector}`, error);
      continue;
    }
  }
  return null;
}

/**
 * Try a single selector strategy and return detailed results
 * Integrates with ConversationPerformanceMonitor for performance tracking
 * Requirements: 1.1, 1.2, 1.3, 1.6
 */
export function trySelector(strategy: SelectorStrategy, context: Document | Element = document): SelectorResult {
  const startTime = performance.now();
  ConversationPerformanceMonitor.start(`selector_strategy_${strategy.name}`);

  try {
    // Try to find message elements using the strategy
    const elements = trySelectorsAll(strategy.selectors.messageElements, context);
    const endTime = performance.now();
    const duration = endTime - startTime;

    const result: SelectorResult = {
      strategy: strategy.name,
      elements: elements,
      success: elements !== null && elements.length > 0,
      performanceMetrics: {
        attemptTime: duration,
        elementCount: elements ? elements.length : 0
      }
    };

    ConversationPerformanceMonitor.end(`selector_strategy_${strategy.name}`);

    // Log selector strategy success/failure with DOMParsingLogger
    // Requirements: 1.5, 1.6
    DOMParsingLogger.logSelectorStrategy(
      strategy.name,
      result.success,
      result.performanceMetrics.elementCount,
      duration,
      result.success ? [] : ['No elements found with strategy selectors']
    );

    if (result.success) {
      console.log(`Selector strategy '${strategy.name}' succeeded: found ${result.performanceMetrics.elementCount} elements in ${duration.toFixed(2)}ms`);
    } else {
      console.warn(`Selector strategy '${strategy.name}' failed: no elements found in ${duration.toFixed(2)}ms`);
    }

    return result;
  } catch (error) {
    const endTime = performance.now();
    const duration = endTime - startTime;

    ConversationPerformanceMonitor.end(`selector_strategy_${strategy.name}`);

    // Log selector strategy error with DOMParsingLogger
    // Requirements: 1.5, 1.6
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    DOMParsingLogger.logSelectorStrategy(
      strategy.name,
      false,
      0,
      duration,
      [errorMessage]
    );

    console.error(`Selector strategy '${strategy.name}' error:`, error);

    return {
      strategy: strategy.name,
      elements: null,
      success: false,
      performanceMetrics: {
        attemptTime: duration,
        elementCount: 0
      }
    };
  }
}

/**
 * Try all selector strategies in priority order until one succeeds
 * Integrates with existing BATCH_SIZE=50 processing considerations
 * Requirements: 1.1, 1.2, 1.3, 1.6
 */
export function tryAllSelectorStrategies(context: Document | Element = document): SelectorResult {
  ConversationPerformanceMonitor.start('all_selector_strategies');

  // Sort strategies by priority (lower number = higher priority)
  const sortedStrategies = [...SELECTOR_STRATEGIES].sort((a, b) => a.priority - b.priority);

  for (const strategy of sortedStrategies) {
    const result = trySelector(strategy, context);

    if (result.success) {
      ConversationPerformanceMonitor.end('all_selector_strategies');
      console.log(`Successfully found elements using strategy: ${strategy.name}`);
      return result;
    }
  }

  ConversationPerformanceMonitor.end('all_selector_strategies');

  // Return failure result with attempted strategies info
  const failedResult: SelectorResult = {
    strategy: 'all_failed',
    elements: null,
    success: false,
    performanceMetrics: {
      attemptTime: 0,
      elementCount: 0
    }
  };

  console.error('All selector strategies failed', {
    attemptedStrategies: sortedStrategies.map(s => s.name),
    performanceMetrics: ConversationPerformanceMonitor.getMetrics()
  });

  return failedResult;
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
 * Multiple extraction methods for text content with fallback strategies
 * textContent → innerText → innerHTML processing order
 * Enhanced with comprehensive HTML entity processing
 * Requirements: 2.1, 2.2, 2.6
 */
const EXTRACTION_METHODS: ExtractionMethod[] = [
  {
    name: 'textContent_clean',
    priority: 1,
    extract: (element: Element, options?: ExtractionOptions) => {
      const content = element.textContent || '';
      if (options?.decodeEntities) {
        return enhancedTextCleanup(content, {
          ...(options.role && { role: options.role }),
          ...(options.preserveMarkdown !== undefined && { preserveMarkdown: options.preserveMarkdown }),
          aggressiveCleanup: false
        });
      }
      return content;
    },
    validate: (content: string) => content.trim().length > 0
  },
  {
    name: 'innerText_formatted',
    priority: 2,
    extract: (element: Element, options?: ExtractionOptions) => {
      const htmlElement = element as HTMLElement;
      const content = htmlElement.innerText || '';
      if (options?.decodeEntities) {
        return enhancedTextCleanup(content, {
          ...(options.role && { role: options.role }),
          ...(options.preserveMarkdown !== undefined && { preserveMarkdown: options.preserveMarkdown }),
          aggressiveCleanup: false
        });
      }
      return content;
    },
    validate: (content: string) => content.trim().length > 0
  },
  {
    name: 'innerHTML_processed',
    priority: 3,
    extract: (element: Element, options?: ExtractionOptions) => {
      let content = element.innerHTML || '';

      // If preserveMarkdown is enabled, use HTML to Markdown conversion
      if (options?.preserveMarkdown) {
        content = htmlToMarkdown(content, {
          preserveCodeBlocks: true,
          useExistingBacktickHandling: true,
          enableTableConversion: true
        });
      } else {
        // Convert <br> tags to line breaks
        content = content.replace(/<br\s*\/?>/gi, '\n');

        // Remove HTML tags while preserving content
        content = content.replace(/<[^>]*>/g, '');
      }

      if (options?.decodeEntities) {
        content = enhancedTextCleanup(content, {
          ...(options.role && { role: options.role }),
          ...(options.preserveMarkdown !== undefined && { preserveMarkdown: options.preserveMarkdown }),
          aggressiveCleanup: true // More aggressive for innerHTML
        });
      }

      return content;
    },
    validate: (content: string) => content.trim().length > 0
  }
];

/**
 * Basic HTML entity decoding for common entities
 * Requirements: 2.1, 2.6
 * @deprecated Use cleanupText for comprehensive HTML entity processing
 */
function decodeBasicHtmlEntities(text: string): string {
  const entityMap = new Map([
    ['&nbsp;', ' '],
    ['&amp;', '&'],
    ['&lt;', '<'],
    ['&gt;', '>'],
    ['&quot;', '"'],
    ['&#39;', "'"],
    ['&#x27;', "'"],
    ['&#x2F;', '/']
  ]);

  let decoded = text;
  for (const [entity, replacement] of entityMap) {
    decoded = decoded.replace(new RegExp(entity, 'g'), replacement);
  }

  return decoded;
}

/**
 * Comprehensive HTML entity decoding and text cleanup
 * Enhanced with advanced whitespace and line break processing
 * Requirements: 2.2, 2.3
 */
export function cleanupText(text: string, options: {
  decodeEntities?: boolean;
  preserveWhitespace?: boolean;
  removeExtraSpaces?: boolean;
  preserveLineBreaks?: boolean;
  normalizeLineBreaks?: boolean;
} = {}): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let cleaned = text;

  // Comprehensive HTML entity decoding
  if (options.decodeEntities !== false) { // Default to true
    cleaned = decodeHtmlEntities(cleaned);
  }

  // Advanced whitespace and line break processing
  if (!options.preserveWhitespace) {
    cleaned = processWhitespaceAndLineBreaks(cleaned, {
      ...(options.preserveLineBreaks !== undefined && { preserveLineBreaks: options.preserveLineBreaks }),
      normalizeLineBreaks: options.normalizeLineBreaks !== false, // Default to true
      removeExtraSpaces: options.removeExtraSpaces !== false // Default to true
    });
  }

  return cleaned;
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
 * HTML to Markdown conversion rules for ChatGPT content
 * Implements 20 conversion rules as specified in requirements
 * Integrates with existing backtick handling and code block protection
 * Requirements: 3.1-3.6, 3.19, 3.20, 3.21-3.25
 */
const MARKDOWN_CONVERSION_RULES: MarkdownConversionRule[] = [
  // Headers (h1-h6) - Requirements: 3.1-3.6
  { name: 'h1', pattern: /<h1[^>]*>(.*?)<\/h1>/gi, replacement: '# $1', priority: 1 },
  { name: 'h2', pattern: /<h2[^>]*>(.*?)<\/h2>/gi, replacement: '## $1', priority: 2 },
  { name: 'h3', pattern: /<h3[^>]*>(.*?)<\/h3>/gi, replacement: '### $1', priority: 3 },
  { name: 'h4', pattern: /<h4[^>]*>(.*?)<\/h4>/gi, replacement: '#### $1', priority: 4 },
  { name: 'h5', pattern: /<h5[^>]*>(.*?)<\/h5>/gi, replacement: '##### $1', priority: 5 },
  { name: 'h6', pattern: /<h6[^>]*>(.*?)<\/h6>/gi, replacement: '###### $1', priority: 6 },

  // Emphasis and strong - Requirements: 3.9-3.12
  // Enhanced strong tag processing to handle data attributes and nested cases
  { name: 'strong', pattern: /<strong[^>]*>(.*?)<\/strong>/gis, replacement: '**$1**', priority: 7 },
  { name: 'b', pattern: /<b[^>]*>(.*?)<\/b>/gis, replacement: '**$1**', priority: 8 },
  { name: 'em', pattern: /<em[^>]*>(.*?)<\/em>/gis, replacement: '*$1*', priority: 9 },
  { name: 'i', pattern: /<i[^>]*>(.*?)<\/i>/gis, replacement: '*$1*', priority: 10 },

  // Code elements - Requirements: 3.13-3.15
  { name: 'inline_code', pattern: /<code[^>]*>(.*?)<\/code>/gi, replacement: '`$1`', priority: 11 },
  {
    name: 'pre_code_block', pattern: /<pre[^>]*><code[^>]*>(.*?)<\/code><\/pre>/gis, replacement: (match, content) => {
      // Use existing backtick handling for code blocks
      try {
        const backtickCount = Math.max(4, findMaxConsecutiveBackticks(content) + 1);
        const backticks = '`'.repeat(backtickCount);
        return `${backticks}\n${content}\n${backticks}`;
      } catch (error) {
        console.warn('Error in pre_code_block conversion:', error);
        return `\`\`\`\`\n${content}\n\`\`\`\``;
      }
    }, priority: 12
  },
  {
    name: 'pre_block', pattern: /<pre[^>]*>(.*?)<\/pre>/gis, replacement: (match, content) => {
      // Use existing backtick handling for code blocks
      try {
        const backtickCount = Math.max(4, findMaxConsecutiveBackticks(content) + 1);
        const backticks = '`'.repeat(backtickCount);
        return `${backticks}\n${content}\n${backticks}`;
      } catch (error) {
        console.warn('Error in pre_block conversion:', error);
        return `\`\`\`\`\n${content}\n\`\`\`\``;
      }
    }, priority: 13
  },

  // Links, quotes, and line breaks - Requirements: 3.16-3.18
  { name: 'links', pattern: /<a[^>]*href=["']([^"']*)["'][^>]*>(.*?)<\/a>/gi, replacement: '[$2]($1)', priority: 14 },
  { name: 'blockquote', pattern: /<blockquote[^>]*>(.*?)<\/blockquote>/gis, replacement: '> $1', priority: 15 },
  { name: 'line_breaks', pattern: /<br[^>]*\/?>/gi, replacement: '\n', priority: 16 },

  // Lists - Requirements: 3.7-3.8 (Enhanced nested list processing)
  {
    name: 'ordered_list', pattern: /<ol[^>]*>(.*?)<\/ol>/gis, replacement: (match, content) => {
      return convertOrderedList(content, 0);
    }, priority: 17
  },
  {
    name: 'unordered_list', pattern: /<ul[^>]*>(.*?)<\/ul>/gis, replacement: (match, content) => {
      return convertUnorderedList(content, 0);
    }, priority: 18
  },

  // HTML entities - Requirements: 3.19-3.20
  { name: 'nbsp_entity', pattern: /&nbsp;/gi, replacement: ' ', priority: 19 },
  {
    name: 'common_entities', pattern: /&(amp|lt|gt|quot|#39|#x27|#x2F);/gi, replacement: (match, entity) => {
      const entityMap: Record<string, string> = {
        'amp': '&', 'lt': '<', 'gt': '>', 'quot': '"', '#39': "'", '#x27': "'", '#x2F': '/'
      };
      return entityMap[entity] || match;
    }, priority: 20
  },

  // Basic HTML tags cleanup - Requirements: 3.1-3.25
  { name: 'paragraph_tags', pattern: /<p[^>]*>(.*?)<\/p>/gis, replacement: '$1', priority: 21 },
  { name: 'div_tags', pattern: /<div[^>]*>(.*?)<\/div>/gis, replacement: '$1', priority: 22 },
  { name: 'span_tags', pattern: /<span[^>]*>(.*?)<\/span>/gis, replacement: '$1', priority: 23 }
];

/**
 * Process nested lists by converting from innermost to outermost
 * Requirements: 3.7, 3.8 - Proper handling of nested list structures
 * 
 * @param html - HTML string containing lists
 * @returns HTML string with lists converted to Markdown
 */
function processNestedLists(html: string): string {
  let processed = html;
  let hasChanges = true;
  let iterations = 0;
  const maxIterations = 10; // Prevent infinite loops

  // Keep processing until no more nested lists are found
  while (hasChanges && iterations < maxIterations) {
    hasChanges = false;
    iterations++;

    // Process innermost unordered lists (those without nested ul tags)
    const ulPattern = /<ul[^>]*>((?:(?!<ul[^>]*>).)*?)<\/ul>/gis;
    processed = processed.replace(ulPattern, (match, content) => {
      hasChanges = true;
      // Calculate indentation level based on nesting depth
      const indentLevel = (processed.substring(0, processed.indexOf(match)).match(/\n  /g) || []).length;
      const result = convertUnorderedList(content, indentLevel);
      // Add newline before the result to ensure proper separation
      return '\n' + result;
    });

    // Process innermost ordered lists (those without nested ol tags)
    const olPattern = /<ol[^>]*>((?:(?!<ol[^>]*>).)*?)<\/ol>/gis;
    processed = processed.replace(olPattern, (match, content) => {
      hasChanges = true;
      // Calculate indentation level based on nesting depth
      const indentLevel = (processed.substring(0, processed.indexOf(match)).match(/\n  /g) || []).length;
      const result = convertOrderedList(content, indentLevel);
      // Add newline before the result to ensure proper separation
      return '\n' + result;
    });
  }

  return processed;
}

/**
 * Convert ordered list HTML content to Markdown with proper nesting support
 * Requirements: 3.7, 3.8 - Ordered list conversion with nested structure handling
 * 
 * @param content - HTML content inside <ol> tags
 * @param indentLevel - Current nesting level for indentation
 * @returns Converted Markdown list string
 */
function convertOrderedList(content: string, indentLevel: number = 0): string {
  const indent = '  '.repeat(indentLevel);
  let counter = 1;
  let result = '';

  // Process each list item
  content.replace(/<li[^>]*>(.*?)<\/li>/gis, (match, liContent) => {
    // Clean up the content (nested lists should already be processed)
    let processedContent = liContent
      .replace(/<[^>]*>/g, '') // Remove remaining HTML tags
      .trim();
    
    // Only normalize whitespace if there are no newlines (indicating nested lists)
    if (!processedContent.includes('\n')) {
      processedContent = processedContent.replace(/\s+/g, ' ');
    }

    // Handle markdown content that might have been processed from nested lists
    if (processedContent.includes('\n')) {
      // This content has nested lists, need to handle them properly
      const lines = processedContent.split('\n');
      const firstLine = lines[0] ? lines[0].trim() : '';
      const nestedLines = lines.slice(1).filter((line: string) => line.trim());
      
      // Check if the first line is already a list item
      let mainContent = '';
      let allNestedLines = [];
      
      if (firstLine.startsWith('- ') || /^\d+\. /.test(firstLine)) {
        // The first line is already a nested list item
        allNestedLines = [firstLine, ...nestedLines];
      } else {
        // The first line is main content
        mainContent = firstLine;
        allNestedLines = nestedLines;
      }
      
      // Add the main content if it exists
      if (mainContent) {
        result += `${indent}${counter}. ${mainContent}\n`;
      } else {
        // If there's no main content, this is just a container for nested lists
        result += `${indent}${counter}. \n`;
      }
      
      // Process all nested lines with proper indentation
      for (const line of allNestedLines) {
        if (line.trim()) {
          if (line.trim().startsWith('- ') || /^\d+\. /.test(line.trim())) {
            // This is a list item, add proper indentation
            result += `${indent}  ${line.trim()}\n`;
          } else {
            // This is continuation content, but might be part of a nested list
            result += `${indent}  ${line.trim()}\n`;
          }
        }
      }
    } else {
      // Simple list item
      if (processedContent) {
        result += `${indent}${counter}. ${processedContent}\n`;
      } else {
        result += `${indent}${counter}. \n`; // Handle empty list items
      }
    }
    
    counter++;
    return match;
  });

  return result;
}

/**
 * Convert unordered list HTML content to Markdown with proper nesting support
 * Requirements: 3.7, 3.8 - Unordered list conversion with nested structure handling
 * 
 * @param content - HTML content inside <ul> tags
 * @param indentLevel - Current nesting level for indentation
 * @returns Converted Markdown list string
 */
function convertUnorderedList(content: string, indentLevel: number = 0): string {
  const indent = '  '.repeat(indentLevel);
  let result = '';

  // Process each list item
  content.replace(/<li[^>]*>(.*?)<\/li>/gis, (match, liContent) => {
    // Clean up the content (nested lists should already be processed)
    let processedContent = liContent
      .replace(/<[^>]*>/g, '') // Remove remaining HTML tags
      .trim();
    
    // Only normalize whitespace if there are no newlines (indicating nested lists)
    if (!processedContent.includes('\n')) {
      processedContent = processedContent.replace(/\s+/g, ' ');
    }

    // Handle markdown content that might have been processed from nested lists
    if (processedContent.includes('\n')) {
      // This content has nested lists, need to handle them properly
      const lines = processedContent.split('\n');
      const firstLine = lines[0] ? lines[0].trim() : '';
      const nestedLines = lines.slice(1).filter((line: string) => line.trim());
      
      // Check if the first line is already a list item
      let mainContent = '';
      let allNestedLines = [];
      
      if (firstLine.startsWith('- ') || /^\d+\. /.test(firstLine)) {
        // The first line is already a nested list item
        allNestedLines = [firstLine, ...nestedLines];
      } else {
        // The first line is main content
        mainContent = firstLine;
        allNestedLines = nestedLines;
      }
      
      // Add the main content if it exists
      if (mainContent) {
        result += `${indent}- ${mainContent}\n`;
      } else {
        // If there's no main content, this is just a container for nested lists
        result += `${indent}- \n`;
      }
      
      // Process all nested lines with proper indentation
      for (const line of allNestedLines) {
        if (line.trim()) {
          if (line.trim().startsWith('- ') || /^\d+\. /.test(line.trim())) {
            // This is a list item, add proper indentation
            result += `${indent}  ${line.trim()}\n`;
          } else {
            // This is continuation content, but might be part of a nested list
            result += `${indent}  ${line.trim()}\n`;
          }
        }
      }
    } else {
      // Simple list item
      if (processedContent) {
        result += `${indent}- ${processedContent}\n`;
      } else {
        result += `${indent}- \n`; // Handle empty list items
      }
    }
    
    return match;
  });

  return result;
}

/**
 * Pre-process nested strong tags to prevent degration
 * Fixes issue where <strong data-start="..." data-end="..."> appears in markdown output
 * This addresses degration introduced after commit 8e02628
 * Requirements: Fix for Task 3 implementation side effects
 */
function preprocessNestedStrongTags(html: string): string {
  let processed = html;

  // Handle nested strong tags within existing markdown bold syntax
  // Pattern: **text<strong data-attributes>content</strong>more text**
  processed = processed.replace(
    /(\*\*[^*]*?)<strong[^>]*>(.*?)<\/strong>([^*]*?\*\*)/gis,
    (match, beforeStrong, strongContent, afterStrong) => {
      // Remove the nested strong tags and keep the content
      return `${beforeStrong}${strongContent}${afterStrong}`;
    }
  );

  // Handle standalone strong tags with data attributes
  // This ensures they get converted to markdown bold properly
  processed = processed.replace(
    /<strong\s+[^>]*data-[^>]*>(.*?)<\/strong>/gis,
    '**$1**'
  );

  return processed;
}

/**
 * Convert HTML string to Markdown format with comprehensive rule support
 * Integrates with existing determineBacktickCount and findMaxConsecutiveBackticks functions
 * Maintains existing code block protection functionality
 * Requirements: 3.1-3.6, 3.19, 3.20, 3.21-3.25
 * 
 * @param html - HTML string to convert to Markdown
 * @param options - Conversion options
 * @returns Converted Markdown string
 */
export function htmlToMarkdown(html: string, options: {
  preserveCodeBlocks?: boolean;
  useExistingBacktickHandling?: boolean;
  enableTableConversion?: boolean;
  chatgptContext?: boolean;
} = {}): string {
  // Input validation and error handling
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Handle empty or whitespace-only input
  if (html.trim() === '') {
    return '';
  }

  try {
    let markdown = html;

    // Step 0: Pre-process nested strong tags to prevent degration
    // This addresses the issue where <strong data-start="..." data-end="..."> appears in output
    // Fix for degration introduced after commit 8e02628
    markdown = preprocessNestedStrongTags(markdown);

    // Step 1: Preserve existing code blocks if requested (default: true)
    const codeBlockPlaceholders: Map<string, string> = new Map();
    if (options.preserveCodeBlocks !== false) {
      markdown = preserveExistingCodeBlocks(markdown, codeBlockPlaceholders);
    }

    // Step 2: Apply non-list conversion rules first (so list content gets converted)
    const sortedRules = [...MARKDOWN_CONVERSION_RULES].sort((a, b) => a.priority - b.priority);
    // Filter out list rules since we'll handle them separately
    const nonListRules = sortedRules.filter(rule => 
      rule.name !== 'ordered_list' && rule.name !== 'unordered_list'
    );

    for (const rule of nonListRules) {
      try {
        if (typeof rule.replacement === 'string') {
          markdown = markdown.replace(rule.pattern, rule.replacement);
        } else {
          markdown = markdown.replace(rule.pattern, rule.replacement);
        }
      } catch (error) {
        console.warn(`Markdown conversion rule '${rule.name}' failed:`, error);
        // Continue with other rules
      }
    }

    // Step 3: Process nested lists after other content is converted
    markdown = processNestedLists(markdown);

    // Step 2.5: Apply HTML entity conversion after other rules to ensure proper processing
    // First decode common entities
    markdown = markdown.replace(/&(amp|lt|gt|quot|#39|#x27|#x2F);/gi, (match, entity) => {
      const entityMap: Record<string, string> = {
        'amp': '&', 'lt': '<', 'gt': '>', 'quot': '"', '#39': "'", '#x27': "'", '#x2F': '/'
      };
      return entityMap[entity] || match;
    });

    // Then handle &nbsp; (after other entities to avoid conflicts)
    markdown = markdown.replace(/&nbsp;/gi, ' ');

    // Step 3: Handle table conversion if enabled (Requirements: 3.21-3.25)
    if (options.enableTableConversion !== false) {
      markdown = convertTablesToMarkdown(markdown);
    }

    // Step 4: Restore preserved code blocks
    if (options.preserveCodeBlocks !== false) {
      markdown = restorePreservedCodeBlocks(markdown, codeBlockPlaceholders);
    }

    // Step 5: Trim leading/trailing whitespace first
    markdown = markdown.trim();

    // Step 6: Final cleanup and normalization
    markdown = finalizeMarkdownConversion(markdown, 
      options.chatgptContext !== undefined ? { chatgptContext: options.chatgptContext } : {}
    );

    return markdown;

  } catch (error) {
    console.error('HTML to Markdown conversion failed:', error);

    // Fallback: return cleaned HTML with basic tag removal
    try {
      return html.replace(/<[^>]*>/g, '').trim();
    } catch (fallbackError) {
      console.error('Fallback conversion also failed:', fallbackError);
      return html; // Return original if all else fails
    }
  }
}

/**
 * Preserve existing code blocks during conversion to prevent double-processing
 * Requirements: 3.19, 3.20 - Integration with existing code block protection
 */
function preserveExistingCodeBlocks(html: string, placeholders: Map<string, string>): string {
  let preserved = html;
  let placeholderIndex = 0;

  // Preserve existing markdown code blocks (```...```)
  preserved = preserved.replace(/```[\s\S]*?```/g, (match) => {
    const placeholder = `__CODE_BLOCK_PLACEHOLDER_${placeholderIndex++}__`;
    placeholders.set(placeholder, match);
    return placeholder;
  });

  // Preserve inline code (`...`)
  preserved = preserved.replace(/`[^`]+`/g, (match) => {
    const placeholder = `__INLINE_CODE_PLACEHOLDER_${placeholderIndex++}__`;
    placeholders.set(placeholder, match);
    return placeholder;
  });

  return preserved;
}

/**
 * Restore preserved code blocks after conversion
 * Requirements: 3.19, 3.20 - Integration with existing code block protection
 */
function restorePreservedCodeBlocks(markdown: string, placeholders: Map<string, string>): string {
  let restored = markdown;

  for (const [placeholder, original] of placeholders) {
    restored = restored.replace(placeholder, original);
  }

  return restored;
}

/**
 * Enhanced HTML tables to Markdown table format conversion
 * Requirements: 3.21-3.25 - Comprehensive table conversion support
 * 
 * Enhancements for Task 3.8:
 * - Improved header detection (th elements and thead/tbody structure)
 * - Enhanced special character escaping (pipe characters, newlines)
 * - Robust cell content processing with HTML element handling
 * - Better integration with extractFromContentElements
 * - Comprehensive error handling and fallback mechanisms
 */
function convertTablesToMarkdown(html: string): string {
  return html.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (match, tableContent) => {
    try {
      // Enhanced table parsing with better structure detection
      const rows: Array<{ cells: string[]; isHeader: boolean }> = [];
      let hasExplicitHeaders = false;

      // First pass: detect if table has explicit header structure
      const hasTheadTbody = /<thead[^>]*>/.test(tableContent) || /<tbody[^>]*>/.test(tableContent);
      const hasThElements = /<th[^>]*>/.test(tableContent);
      hasExplicitHeaders = hasTheadTbody || hasThElements;

      // Process table rows with enhanced header detection
      tableContent.replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (rowMatch: string, rowContent: string) => {
        const cells: string[] = [];
        let isHeaderRow = false;

        // Check if this row is in thead or contains th elements
        const parentThead = tableContent.substring(0, tableContent.indexOf(rowMatch)).includes('<thead');
        const containsThElements = /<th[^>]*>/.test(rowContent);
        isHeaderRow = parentThead || containsThElements;

        // Extract cells with enhanced processing
        rowContent.replace(/<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi, (cellMatch: string, cellType: string, cellContent: string) => {
          // Enhanced cell content processing
          let cleanContent = processTableCellContent(cellContent);
          cells.push(cleanContent);
          return cellMatch;
        });

        if (cells.length > 0) {
          rows.push({ cells, isHeader: isHeaderRow });
        }

        return rowMatch;
      });

      if (rows.length === 0) {
        console.warn('No table rows found, returning original HTML');
        return match; // Return original if no rows found
      }

      // Enhanced Markdown table generation
      return generateMarkdownTable(rows, hasExplicitHeaders);

    } catch (error) {
      console.error('Enhanced table conversion failed:', error);
      // Fallback to basic table conversion
      return fallbackTableConversion(tableContent);
    }
  });
}

/**
 * Process table cell content with comprehensive cleaning and escaping
 * Requirements: 3.24, 3.25 - Special character escaping and newline handling
 */
function processTableCellContent(cellContent: string): string {
  let cleanContent = cellContent;

  // Step 1: Convert HTML elements to text while preserving meaning
  // Handle common HTML elements that might appear in table cells
  cleanContent = cleanContent
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**') // Preserve bold formatting
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*') // Preserve italic formatting
    .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
    .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`') // Preserve code formatting
    .replace(/<a[^>]*href=["']([^"']*)["'][^>]*>(.*?)<\/a>/gi, '[$2]($1)'); // Preserve links

  // Step 2: Handle line breaks and newlines (Requirement 3.25)
  cleanContent = cleanContent
    .replace(/<br\s*\/?>/gi, ' ') // Convert <br> tags to spaces in tables
    .replace(/\r?\n/g, ' ') // Convert actual newlines to spaces
    .replace(/\s+/g, ' '); // Normalize multiple spaces to single space

  // Step 3: Remove remaining HTML tags
  cleanContent = cleanContent.replace(/<[^>]*>/g, '');

  // Step 4: Comprehensive HTML entity decoding
  cleanContent = decodeTableCellEntities(cleanContent);

  // Step 5: Escape special characters for Markdown table compatibility (Requirement 3.24)
  cleanContent = cleanContent
    .replace(/\|/g, '\\|') // Escape pipe characters - critical for table structure
    .trim();

  // Step 6: Ensure non-empty cells (minimum space for empty cells)
  return cleanContent || ' '; // Use single space for empty cells to maintain table structure
}

/**
 * Decode HTML entities specifically for table cell content
 * Requirements: 3.24 - Comprehensive entity handling
 */
function decodeTableCellEntities(text: string): string {
  // Enhanced entity map for table cells
  const entityMap = new Map([
    ['&nbsp;', ' '],
    ['&amp;', '&'],
    ['&lt;', '<'],
    ['&gt;', '>'],
    ['&quot;', '"'],
    ['&#39;', "'"],
    ['&#x27;', "'"],
    ['&#x2F;', '/'],
    ['&apos;', "'"],
    ['&cent;', '¢'],
    ['&pound;', '£'],
    ['&yen;', '¥'],
    ['&euro;', '€'],
    ['&copy;', '©'],
    ['&reg;', '®'],
    ['&trade;', '™']
  ]);

  let decoded = text;
  for (const [entity, replacement] of entityMap) {
    decoded = decoded.replace(new RegExp(entity, 'g'), replacement);
  }

  // Handle numeric entities
  decoded = decoded.replace(/&#(\d+);/g, (match, num) => {
    try {
      return String.fromCharCode(parseInt(num, 10));
    } catch (error) {
      return match; // Return original if conversion fails
    }
  });

  // Handle hex entities
  decoded = decoded.replace(/&#x([0-9a-fA-F]+);/g, (match, hex) => {
    try {
      return String.fromCharCode(parseInt(hex, 16));
    } catch (error) {
      return match; // Return original if conversion fails
    }
  });

  return decoded;
}

/**
 * Generate Markdown table from processed rows
 * Requirements: 3.21, 3.22, 3.23 - Table structure generation
 */
function generateMarkdownTable(rows: Array<{ cells: string[]; isHeader: boolean }>, hasExplicitHeaders: boolean): string {
  if (rows.length === 0) {
    return '';
  }

  let markdownTable = '';
  let headerProcessed = false;

  // Determine maximum column count for consistent table structure
  const maxColumns = Math.max(...rows.map(row => row.cells.length));

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue; // Skip undefined rows
    
    // Pad row to maximum column count
    const paddedCells = [...row.cells];
    while (paddedCells.length < maxColumns) {
      paddedCells.push(' '); // Add empty cells
    }

    // Format as Markdown table row
    const markdownRow = `| ${paddedCells.join(' | ')} |`;
    markdownTable += markdownRow + '\n';

    // Add separator row after first row (header) or after explicit header rows
    const shouldAddSeparator = !headerProcessed && (
      i === 0 || // Always add separator after first row
      (hasExplicitHeaders && row.isHeader) // Or after explicit header rows
    );
    
    if (shouldAddSeparator) {
      const separators = Array(maxColumns).fill('---');
      const separatorRow = `| ${separators.join(' | ')} |`;
      markdownTable += separatorRow + '\n';
      headerProcessed = true;
    }
  }

  return '\n' + markdownTable + '\n';
}

/**
 * Fallback table conversion for error cases
 * Provides basic table conversion when enhanced processing fails
 */
function fallbackTableConversion(tableContent: string): string {
  try {
    console.warn('Using fallback table conversion');
    
    // Simple row extraction
    const rows: string[][] = [];
    tableContent.replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (rowMatch: string, rowContent: string) => {
      const cells: string[] = [];
      rowContent.replace(/<(th|td)[^>]*>([\s\S]*?)<\/\1>/gi, (cellMatch: string, cellType: string, cellContent: string) => {
        // Basic cleaning
        let cleanContent = cellContent
          .replace(/<[^>]*>/g, '') // Remove all HTML tags
          .replace(/\|/g, '\\|') // Escape pipes
          .replace(/\s+/g, ' ') // Normalize whitespace
          .trim();
        
        cells.push(cleanContent || ' ');
        return cellMatch;
      });
      
      if (cells.length > 0) {
        rows.push(cells);
      }
      return rowMatch;
    });

    if (rows.length === 0) {
      return ''; // Return empty string if no rows found
    }

    // Generate basic markdown table
    let markdownTable = '';
    if (rows[0]) {
      markdownTable += '| ' + rows[0].join(' | ') + ' |\n';
      const separators = rows[0].map(() => '---');
      markdownTable += '| ' + separators.join(' | ') + ' |\n';
      
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (row) {
          markdownTable += '| ' + row.join(' | ') + ' |\n';
        }
      }
    }

    return '\n' + markdownTable + '\n';

  } catch (fallbackError) {
    console.error('Fallback table conversion also failed:', fallbackError);
    return ''; // Return empty string as last resort
  }
}

/**
 * Final cleanup and normalization of converted Markdown
 * Requirements: 3.1-3.25 - Final processing and cleanup
 */
function finalizeMarkdownConversion(markdown: string, options: {
  chatgptContext?: boolean;
} = {}): string {
  let finalized = markdown;

  // Special handling for ChatGPT content: convert single line breaks to spaces
  // This addresses the specific issue where <br> tags in ChatGPT content should not create line breaks
  if (options.chatgptContext) {
    // This is ChatGPT content, convert single line breaks to spaces for continuous text
    finalized = finalized.replace(/(?<!\n)\n(?!\n)/g, '');
  }

  // Remove excessive whitespace but preserve list structure
  finalized = finalized.replace(/\n{3,}/g, '\n\n'); // Limit consecutive newlines
  finalized = finalized.replace(/[ \t]+$/gm, ''); // Remove trailing spaces

  // Normalize list formatting
  finalized = finalized.replace(/^(\d+\.)\s*/gm, '$1 '); // Ensure space after list numbers
  finalized = finalized.replace(/^(-)\s*/gm, '$1 '); // Ensure space after list bullets

  // Clean up header formatting
  finalized = finalized.replace(/^(#{1,6})\s*/gm, '$1 '); // Ensure space after header hashes

  // Clean up blockquote formatting (only for actual blockquotes, not standalone > characters)
  finalized = finalized.replace(/^(>)(?=\S)/gm, '$1 '); // Ensure space after blockquote marker only when followed by non-whitespace

  // Ensure lists end with a newline
  if (finalized.match(/\d+\.\s.*$/) || finalized.match(/-\s.*$/)) {
    finalized += '\n';
  }

  return finalized;
}

/**
 * Advanced whitespace and line break processing
 * Balances removal of extra spaces with preservation of intentional formatting
 * Enhanced with intelligent content analysis and context-aware processing
 * Requirements: 2.3
 */
export function processWhitespaceAndLineBreaks(text: string, options: {
  preserveLineBreaks?: boolean;
  normalizeLineBreaks?: boolean;
  removeExtraSpaces?: boolean;
  preserveIndentation?: boolean;
  contentType?: 'user' | 'assistant' | 'generic';
  hasCodeBlocks?: boolean;
  hasMarkdown?: boolean;
} = {}): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let processed = text;

  // Step 1: Normalize line breaks (convert all to \n)
  if (options.normalizeLineBreaks !== false) {
    processed = normalizeLineBreaks(processed);
  }

  // Step 2: Convert HTML <br> tags to line breaks with intelligent spacing
  processed = convertHtmlLineBreaks(processed);

  // Step 3: Process intentional line breaks vs accidental ones
  if (options.preserveLineBreaks !== false) {
    processed = preserveIntentionalLineBreaks(processed, {
      ...(options.contentType && { contentType: options.contentType }),
      ...(options.hasCodeBlocks !== undefined && { hasCodeBlocks: options.hasCodeBlocks }),
      ...(options.hasMarkdown !== undefined && { hasMarkdown: options.hasMarkdown })
    });
  }

  // Step 4: Handle spaces and tabs with context awareness
  if (options.removeExtraSpaces !== false) {
    processed = processSpaces(processed, {
      ...(options.preserveIndentation !== undefined && { preserveIndentation: options.preserveIndentation }),
      ...(options.contentType && { contentType: options.contentType }),
      ...(options.hasCodeBlocks !== undefined && { hasCodeBlocks: options.hasCodeBlocks })
    });
  }

  // Step 5: Final cleanup and validation
  processed = finalizeWhitespaceProcessing(processed, options);

  return processed;
}

/**
 * Normalize different line break formats to consistent \n
 * Requirements: 2.3
 */
export function normalizeLineBreaks(text: string): string {
  // Convert Windows line breaks (\r\n) to Unix (\n)
  let normalized = text.replace(/\r\n/g, '\n');

  // Convert Mac line breaks (\r) to Unix (\n)
  normalized = normalized.replace(/\r/g, '\n');

  // Convert HTML line breaks to actual line breaks
  normalized = convertHtmlLineBreaks(normalized);

  return normalized;
}

/**
 * Convert HTML <br> tags to line breaks with intelligent spacing
 * Enhanced with context-aware processing and improved pattern recognition
 * Requirements: 2.3
 */
export function convertHtmlLineBreaks(text: string): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let converted = text;

  // Step 1: Convert various <br> tag formats to line breaks
  // Handle: <br>, <br/>, <br />, <BR>, etc. with case-insensitive matching
  converted = converted.replace(/<br\s*\/?>/gi, '\n');

  // Step 2: Handle multiple consecutive <br> tags with intelligent spacing
  // Convert patterns like <br><br> or <br/><br/> to double line breaks
  converted = converted.replace(/(<br\s*\/?>[\s\n]*){2,}/gi, '\n\n');

  // Step 3: Handle <br> tags with surrounding whitespace more intelligently
  // Remove whitespace around <br> tags but preserve intentional spacing
  converted = converted.replace(/\s*<br\s*\/?>\s*/gi, '\n');

  // Step 4: Handle line breaks within common HTML block elements
  // Convert block element boundaries to appropriate line breaks
  converted = converted.replace(/<\/p>\s*<p[^>]*>/gi, '\n\n');
  converted = converted.replace(/<\/div>\s*<div[^>]*>/gi, '\n');
  converted = converted.replace(/<\/h[1-6]>\s*<[^>]*>/gi, '\n\n');
  converted = converted.replace(/<\/li>\s*<li[^>]*>/gi, '\n');

  // Step 5: Handle self-closing variations and edge cases
  // Handle XHTML-style self-closing tags
  converted = converted.replace(/<br\s*\/>/gi, '\n');

  // Handle <br> tags within inline elements
  converted = converted.replace(/(<[^>]*>)\s*<br\s*\/?>\s*(<\/[^>]*>)/gi, '$1\n$2');

  // Step 6: Clean up excessive line breaks created by conversion
  // Limit consecutive line breaks to maximum of 2 (paragraph separation)
  converted = converted.replace(/\n{3,}/g, '\n\n');

  // Step 7: Handle edge case where <br> appears at start/end of content
  converted = converted.replace(/^\n+/, '').replace(/\n+$/, '');

  // Step 8: Handle empty or whitespace-only input
  if (converted.trim() === '') {
    return '';
  }

  return converted;
}

/**
 * Preserve intentional line breaks while removing accidental ones
 * Enhanced with content-type awareness and improved heuristics
 * Requirements: 2.3
 */
export function preserveIntentionalLineBreaks(text: string, options: {
  contentType?: 'user' | 'assistant' | 'generic';
  hasCodeBlocks?: boolean;
  hasMarkdown?: boolean;
} = {}): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let preserved = text;

  // Step 1: Normalize paragraph breaks (double line breaks)
  preserved = preserved.replace(/\n\s*\n/g, '\n\n');

  // Step 2: Content-type specific line break processing
  if (options.contentType === 'user') {
    preserved = preserveUserLineBreaks(preserved);
  } else if (options.contentType === 'assistant') {
    preserved = preserveAssistantLineBreaks(preserved, {
      ...(options.hasCodeBlocks !== undefined && { hasCodeBlocks: options.hasCodeBlocks }),
      ...(options.hasMarkdown !== undefined && { hasMarkdown: options.hasMarkdown })
    });
  } else {
    preserved = preserveGenericLineBreaks(preserved);
  }

  // Step 3: Preserve line breaks around special content structures
  if (options.hasCodeBlocks !== false) {
    preserved = preserveCodeBlockLineBreaks(preserved);
  }

  if (options.hasMarkdown !== false) {
    preserved = preserveMarkdownLineBreaks(preserved);
  }

  // Step 4: Final cleanup of excessive line breaks
  preserved = preserved.replace(/\n{3,}/g, '\n\n');

  return preserved;
}

/**
 * Preserve line breaks in user content with simpler heuristics
 * Requirements: 2.3
 */
function preserveUserLineBreaks(text: string): string {
  let preserved = text;

  // Remove single line breaks that appear to be accidental in user messages
  // More aggressive removal since user messages are typically simpler
  preserved = preserved.replace(/([a-z,])\n([a-z])/g, '$1 $2');

  // Preserve line breaks after punctuation (likely intentional)
  preserved = preserved.replace(/([.!?:;])\n/g, '$1\n');

  // Preserve line breaks before common user patterns
  preserved = preserved.replace(/\n(\s*[-*+•]\s)/g, '\n$1');
  preserved = preserved.replace(/\n(\s*\d+\.\s)/g, '\n$1');

  // Preserve line breaks around questions
  preserved = preserved.replace(/(\?)\n([A-Z])/g, '$1\n\n$2');

  return preserved;
}

/**
 * Preserve line breaks in assistant content with markdown awareness
 * Requirements: 2.3
 */
function preserveAssistantLineBreaks(text: string, options: {
  hasCodeBlocks?: boolean;
  hasMarkdown?: boolean;
} = {}): string {
  let preserved = text;

  // More conservative approach for assistant messages
  // Only remove line breaks that are clearly accidental

  // Remove line breaks in the middle of sentences (but be more careful)
  preserved = preserved.replace(/([a-z,])\n([a-z][^A-Z]*[a-z])/g, '$1 $2');

  // Preserve line breaks after punctuation
  preserved = preserved.replace(/([.!?:;])\n/g, '$1\n');

  // Preserve line breaks before list items (more comprehensive)
  preserved = preserved.replace(/\n(\s*[-*+•]\s)/g, '\n$1');
  preserved = preserved.replace(/\n(\s*\d+\.\s)/g, '\n$1');

  // Preserve line breaks around headers (markdown)
  if (options.hasMarkdown) {
    preserved = preserved.replace(/\n(#+\s)/g, '\n\n$1');
    preserved = preserved.replace(/(#+.*)\n([^#\n])/g, '$1\n\n$2');
  }

  // Preserve line breaks around emphasis and formatting
  preserved = preserved.replace(/\n(\*\*[^*]+\*\*)/g, '\n\n$1');
  preserved = preserved.replace(/(\*\*[^*]+\*\*)\n/g, '$1\n\n');

  return preserved;
}

/**
 * Generic line break preservation for unknown content types
 * Requirements: 2.3
 */
function preserveGenericLineBreaks(text: string): string {
  let preserved = text;

  // Balanced approach - remove obvious accidental breaks
  preserved = preserved.replace(/([a-z,])\n([a-z])/g, '$1 $2');

  // Preserve line breaks after punctuation
  preserved = preserved.replace(/([.!?:;])\n/g, '$1\n');

  // Preserve line breaks before list items
  preserved = preserved.replace(/\n(\s*[-*+•]\s)/g, '\n$1');
  preserved = preserved.replace(/\n(\s*\d+\.\s)/g, '\n$1');

  return preserved;
}

/**
 * Preserve line breaks around code blocks
 * Requirements: 2.3
 */
function preserveCodeBlockLineBreaks(text: string): string {
  let preserved = text;

  // Ensure proper spacing around code blocks
  preserved = preserved.replace(/\n(\s*```)/g, '\n\n$1');
  preserved = preserved.replace(/(```\s*)\n/g, '$1\n\n');

  // Preserve line breaks around inline code when it appears to be standalone
  preserved = preserved.replace(/\n(`[^`]+`)\n/g, '\n\n$1\n\n');

  // Don't modify line breaks within code blocks
  // This is handled by preserveCodeBlockFormatting function

  return preserved;
}

/**
 * Preserve line breaks around markdown structures
 * Requirements: 2.3
 */
function preserveMarkdownLineBreaks(text: string): string {
  let preserved = text;

  // Preserve line breaks around headers
  preserved = preserved.replace(/\n(#+\s)/g, '\n\n$1');
  preserved = preserved.replace(/(#+.*)\n([^#\n])/g, '$1\n\n$2');

  // Preserve line breaks around blockquotes
  preserved = preserved.replace(/\n(>\s)/g, '\n\n$1');
  preserved = preserved.replace(/(>\s.*)\n([^>\n])/g, '$1\n\n$2');

  // Preserve line breaks around horizontal rules
  preserved = preserved.replace(/\n(---+|===+|\*\*\*+)\n/g, '\n\n$1\n\n');

  // Preserve line breaks around tables
  preserved = preserved.replace(/\n(\|.*\|)\n/g, '\n\n$1\n\n');

  return preserved;
}

/**
 * Process spaces and tabs with intelligent preservation
 * Enhanced with content-type awareness and improved heuristics
 * Requirements: 2.3
 */
export function processSpaces(text: string, options: {
  preserveIndentation?: boolean;
  contentType?: 'user' | 'assistant' | 'generic';
  hasCodeBlocks?: boolean;
} = {}): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let processed = text;

  // Determine processing strategy based on content characteristics
  const shouldPreserveIndentation = options.preserveIndentation ||
    options.hasCodeBlocks ||
    options.contentType === 'assistant';

  if (shouldPreserveIndentation) {
    // Preserve indentation at the beginning of lines
    processed = processSpacesWithIndentation(processed, {
      ...(options.contentType && { contentType: options.contentType }),
      ...(options.hasCodeBlocks !== undefined && { hasCodeBlocks: options.hasCodeBlocks })
    });
  } else {
    // Standard space processing
    processed = processSpacesStandard(processed, {
      ...(options.contentType && { contentType: options.contentType })
    });
  }

  return processed;
}

/**
 * Process spaces while preserving indentation structure
 * Enhanced with content-type awareness and improved pattern recognition
 * Requirements: 2.3
 */
function processSpacesWithIndentation(text: string, options: {
  contentType?: 'user' | 'assistant' | 'generic';
  hasCodeBlocks?: boolean;
} = {}): string {
  let processed = text;

  // Step 1: Handle code blocks specially (preserve all whitespace within them)
  if (options.hasCodeBlocks) {
    processed = preserveCodeBlockSpacing(processed);
  }

  // Step 2: Replace multiple spaces within lines (but not at line start)
  // Use a more sophisticated approach that considers context
  processed = processed.replace(/(?<!^|\n)[ \t]{2,}/gm, (match, offset, string) => {
    // Check if we're inside a code block
    const beforeMatch = string.substring(0, offset);
    const inCodeBlock = isInsideCodeBlock(beforeMatch);

    if (inCodeBlock) {
      return match; // Preserve spacing in code blocks
    }

    // For non-code content, replace with single space
    return ' ';
  });

  // Step 3: Remove trailing spaces from lines (but preserve in code blocks)
  processed = processed.replace(/[ \t]+$/gm, '');

  // Step 4: Normalize indentation (convert tabs to spaces for consistency)
  // But be more careful about code blocks
  processed = processed.replace(/^\t+/gm, (match, offset, string) => {
    const beforeMatch = string.substring(0, offset);
    const inCodeBlock = isInsideCodeBlock(beforeMatch);

    if (inCodeBlock) {
      return match; // Preserve tabs in code blocks
    }

    // Convert tabs to 2 spaces for consistency
    return '  '.repeat(match.length);
  });

  // Step 5: Handle special indentation patterns based on content type
  if (options.contentType === 'assistant') {
    processed = processAssistantIndentation(processed);
  }

  return processed;
}

/**
 * Check if a position in text is inside a code block
 * Requirements: 2.3
 */
function isInsideCodeBlock(textBefore: string): boolean {
  // Count code block markers before this position
  const codeBlockMarkers = textBefore.match(/```/g) || [];

  // If odd number of markers, we're inside a code block
  return codeBlockMarkers.length % 2 === 1;
}

/**
 * Preserve spacing within code blocks
 * Requirements: 2.3
 */
function preserveCodeBlockSpacing(text: string): string {
  // This function ensures that spacing within code blocks is not modified
  // The actual preservation is handled by the regex patterns above
  return text;
}

/**
 * Process indentation specific to assistant content
 * Requirements: 2.3
 */
function processAssistantIndentation(text: string): string {
  let processed = text;

  // Preserve indentation for list items
  processed = processed.replace(/^(\s*)([-*+•]|\d+\.)\s/gm, (match, indent, marker) => {
    // Normalize indent to 2-space increments
    const normalizedIndent = '  '.repeat(Math.floor(indent.length / 2));
    return `${normalizedIndent}${marker} `;
  });

  // Preserve indentation for blockquotes
  processed = processed.replace(/^(\s*)(>)\s/gm, (match, indent, marker) => {
    const normalizedIndent = '  '.repeat(Math.floor(indent.length / 2));
    return `${normalizedIndent}${marker} `;
  });

  return processed;
}

/**
 * Standard space processing without indentation preservation
 * Enhanced with content-type awareness and improved edge case handling
 * Requirements: 2.3
 */
function processSpacesStandard(text: string, options: {
  contentType?: 'user' | 'assistant' | 'generic';
} = {}): string {
  let processed = text;

  // Step 1: Replace multiple spaces with single space (but be context-aware)
  processed = processed.replace(/[ \t]+/g, (match, offset, string) => {
    // Check context around the match
    const before = string.charAt(offset - 1);
    const after = string.charAt(offset + match.length);

    // Preserve multiple spaces in certain contexts
    if (before === '.' && after === ' ') {
      // After sentence ending, might be intentional double space
      return '  ';
    }

    return ' ';
  });

  // Step 2: Remove trailing spaces from lines
  processed = processed.replace(/[ \t]+$/gm, '');

  // Step 3: Remove leading spaces from lines (but consider content type)
  if (options.contentType === 'user') {
    // More aggressive for user content
    processed = processed.replace(/^[ \t]+/gm, '');
  } else {
    // More conservative for assistant/generic content
    processed = processed.replace(/^[ \t]+/gm, (match, offset, string) => {
      const line = string.substring(offset).split('\n')[0];

      // Preserve leading spaces if line looks like a list item or quote
      if (/^[-*+•]\s/.test(line.trim()) || /^\d+\.\s/.test(line.trim()) || /^>\s/.test(line.trim())) {
        return match.length > 4 ? '  ' : match; // Normalize but preserve some indentation
      }

      return ''; // Remove leading spaces for regular lines
    });
  }

  // Step 4: Clean up spaces around line breaks
  processed = processed.replace(/ +\n/g, '\n');
  processed = processed.replace(/\n +/g, '\n');

  // Step 5: Handle special spacing patterns
  processed = handleSpecialSpacingPatterns(processed, options);

  return processed;
}

/**
 * Handle special spacing patterns based on content type
 * Requirements: 2.3
 */
function handleSpecialSpacingPatterns(text: string, options: {
  contentType?: 'user' | 'assistant' | 'generic';
} = {}): string {
  let processed = text;

  // Handle spacing around punctuation
  processed = processed.replace(/\s+([.!?:;,])/g, '$1');
  processed = processed.replace(/([.!?])\s+/g, '$1 ');

  // Handle spacing around parentheses and brackets
  processed = processed.replace(/\(\s+/g, '(');
  processed = processed.replace(/\s+\)/g, ')');
  processed = processed.replace(/\[\s+/g, '[');
  processed = processed.replace(/\s+\]/g, ']');

  // Content-type specific patterns
  if (options.contentType === 'assistant') {
    // Handle spacing around markdown formatting
    processed = processed.replace(/\*\s+/g, '* ');
    processed = processed.replace(/\s+\*/g, ' *');
    processed = processed.replace(/#\s+/g, '# ');
  }

  return processed;
}

/**
 * Finalize whitespace processing with validation and cleanup
 * Requirements: 2.3
 */
function finalizeWhitespaceProcessing(text: string, options: {
  preserveLineBreaks?: boolean;
  normalizeLineBreaks?: boolean;
  removeExtraSpaces?: boolean;
  preserveIndentation?: boolean;
  contentType?: 'user' | 'assistant' | 'generic';
  hasCodeBlocks?: boolean;
  hasMarkdown?: boolean;
} = {}): string {
  let finalized = text;

  // Step 1: Final cleanup of excessive whitespace
  finalized = finalized.replace(/[ \t]{3,}/g, '  '); // Max 2 spaces
  finalized = finalized.replace(/\n{4,}/g, '\n\n\n'); // Max 3 line breaks

  // Step 2: Ensure consistent line ending
  finalized = finalized.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Step 3: Clean up whitespace at text boundaries
  finalized = finalized.trim();

  // Step 4: Validate and fix common whitespace issues
  finalized = validateAndFixWhitespace(finalized, options);

  return finalized;
}

/**
 * Validate and fix common whitespace issues
 * Requirements: 2.3
 */
function validateAndFixWhitespace(text: string, options: {
  contentType?: 'user' | 'assistant' | 'generic';
  hasCodeBlocks?: boolean;
  hasMarkdown?: boolean;
} = {}): string {
  let validated = text;

  // Fix spacing around punctuation
  validated = validated.replace(/\s+([.!?:;,])/g, '$1');
  validated = validated.replace(/([.!?])\s{2,}/g, '$1 ');

  // Fix spacing around quotes (disabled to preserve existing behavior)
  // TODO: Implement more intelligent quote spacing that doesn't break existing tests
  // validated = validated.replace(/"\s{3,}/g, '" ');
  // validated = validated.replace(/\s{3,}"/g, ' "');
  // validated = validated.replace(/'\s{3,}/g, "' ");
  // validated = validated.replace(/\s{3,}'/g, " '");

  // Fix spacing in common patterns
  validated = validated.replace(/\s+,\s+/g, ', ');
  validated = validated.replace(/\s+\.\s+/g, '. ');

  // Content-specific validation
  if (options.contentType === 'assistant' && options.hasMarkdown) {
    validated = validateMarkdownWhitespace(validated);
  }

  if (options.hasCodeBlocks) {
    validated = validateCodeBlockWhitespace(validated);
  }

  return validated;
}

/**
 * Validate whitespace in markdown content
 * Requirements: 2.3
 */
function validateMarkdownWhitespace(text: string): string {
  let validated = text;

  // Ensure proper spacing around headers
  validated = validated.replace(/(#+)\s*/g, '$1 ');

  // Ensure proper spacing in lists
  validated = validated.replace(/^(\s*)([-*+•])\s*/gm, '$1$2 ');
  validated = validated.replace(/^(\s*)(\d+\.)\s*/gm, '$1$2 ');

  // Ensure proper spacing around emphasis
  validated = validated.replace(/\*\*\s+/g, '**');
  validated = validated.replace(/\s+\*\*/g, '**');
  validated = validated.replace(/\*\s+/g, '*');
  validated = validated.replace(/\s+\*/g, '*');

  return validated;
}

/**
 * Validate whitespace in code blocks
 * Requirements: 2.3
 */
function validateCodeBlockWhitespace(text: string): string {
  // For code blocks, we generally want to preserve whitespace as-is
  // This function mainly ensures the code block boundaries are clean
  let validated = text;

  // Ensure clean boundaries around code blocks
  validated = validated.replace(/```\s*\n\s*/g, '```\n');
  validated = validated.replace(/\s*\n\s*```/g, '\n```');

  return validated;
}

/**
 * Enhanced whitespace processing for different content types
 * Requirements: 2.3
 */
export function enhancedWhitespaceProcessing(text: string, contentType: {
  role?: 'user' | 'assistant';
  hasCodeBlocks?: boolean;
  hasMarkdown?: boolean;
  preserveFormatting?: boolean;
} = {}): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let processed = text;

  // Detect content characteristics if not provided
  const hasCodeBlocks = contentType.hasCodeBlocks ?? /```[\s\S]*?```|`[^`]+`/.test(text);
  const hasMarkdown = contentType.hasMarkdown ?? /[*_#`\[\]()]/g.test(text);
  const preserveFormatting = contentType.preserveFormatting ?? (hasCodeBlocks || hasMarkdown);

  if (contentType.role === 'user') {
    // User messages: simpler processing, preserve natural formatting
    processed = processWhitespaceAndLineBreaks(processed, {
      preserveLineBreaks: true,
      normalizeLineBreaks: true,
      removeExtraSpaces: true,
      preserveIndentation: false,
      contentType: 'user',
      hasCodeBlocks: hasCodeBlocks,
      hasMarkdown: hasMarkdown
    });
  } else if (contentType.role === 'assistant') {
    // Assistant messages: preserve markdown and code formatting
    processed = processWhitespaceAndLineBreaks(processed, {
      preserveLineBreaks: true,
      normalizeLineBreaks: true,
      removeExtraSpaces: !preserveFormatting,
      preserveIndentation: hasCodeBlocks,
      contentType: 'assistant',
      hasCodeBlocks: hasCodeBlocks,
      hasMarkdown: hasMarkdown
    });

    // Special handling for code blocks
    if (hasCodeBlocks) {
      processed = preserveCodeBlockFormatting(processed);
    }
  } else {
    // Generic content: balanced approach
    processed = processWhitespaceAndLineBreaks(processed, {
      preserveLineBreaks: preserveFormatting,
      normalizeLineBreaks: true,
      removeExtraSpaces: !preserveFormatting,
      preserveIndentation: preserveFormatting,
      contentType: 'generic',
      hasCodeBlocks: hasCodeBlocks,
      hasMarkdown: hasMarkdown
    });
  }

  return processed;
}

/**
 * Preserve formatting within code blocks
 * Requirements: 2.3
 */
function preserveCodeBlockFormatting(text: string): string {
  let preserved = text;

  // Preserve whitespace within code blocks (```...```)
  preserved = preserved.replace(/(```[\s\S]*?```)/g, (match) => {
    // Don't process whitespace within code blocks
    return match;
  });

  // Preserve whitespace within inline code (`...`)
  preserved = preserved.replace(/(`[^`]+`)/g, (match) => {
    // Don't process whitespace within inline code
    return match;
  });

  return preserved;
}

/**
 * Comprehensive HTML entity decoding
 * Handles named entities, numeric entities, and hexadecimal entities
 * Requirements: 2.2
 */
export function decodeHtmlEntities(text: string): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let decoded = text;

  // Named HTML entities (most common)
  const namedEntities = new Map([
    // Basic entities
    ['&nbsp;', ' '],
    ['&amp;', '&'],
    ['&lt;', '<'],
    ['&gt;', '>'],
    ['&quot;', '"'],
    ['&apos;', "'"],

    // Extended entities
    ['&copy;', '©'],
    ['&reg;', '®'],
    ['&trade;', '™'],
    ['&hellip;', '…'],
    ['&mdash;', '—'],
    ['&ndash;', '–'],
    ['&lsquo;', '\u2018'],
    ['&rsquo;', '\u2019'],
    ['&ldquo;', '\u201C'],
    ['&rdquo;', '\u201D'],
    ['&bull;', '•'],
    ['&middot;', '·'],
    ['&sect;', '§'],
    ['&para;', '¶'],
    ['&dagger;', '†'],
    ['&Dagger;', '‡'],
    ['&permil;', '‰'],
    ['&lsaquo;', '‹'],
    ['&rsaquo;', '›'],
    ['&euro;', '€'],
    ['&pound;', '£'],
    ['&yen;', '¥'],
    ['&cent;', '¢'],
    ['&curren;', '¤']
  ]);

  // Replace named entities
  for (const [entity, replacement] of namedEntities) {
    decoded = decoded.replace(new RegExp(escapeRegExp(entity), 'g'), replacement);
  }

  // Numeric character references (decimal)
  decoded = decoded.replace(/&#(\d+);/g, (match, num) => {
    try {
      const charCode = parseInt(num, 10);
      if (charCode >= 32 && charCode <= 126) { // Printable ASCII range
        return String.fromCharCode(charCode);
      } else if (charCode > 126 && charCode < 65536) { // Extended Unicode range
        return String.fromCharCode(charCode);
      }
      return match; // Keep original if out of safe range
    } catch (error) {
      console.warn(`Failed to decode numeric entity: ${match}`);
      return match;
    }
  });

  // Hexadecimal character references
  decoded = decoded.replace(/&#x([0-9a-fA-F]+);/g, (match, hex) => {
    try {
      const charCode = parseInt(hex, 16);
      if (charCode >= 32 && charCode <= 126) { // Printable ASCII range
        return String.fromCharCode(charCode);
      } else if (charCode > 126 && charCode < 65536) { // Extended Unicode range
        return String.fromCharCode(charCode);
      }
      return match; // Keep original if out of safe range
    } catch (error) {
      console.warn(`Failed to decode hex entity: ${match}`);
      return match;
    }
  });

  // Handle common malformed entities (without semicolon)
  const malformedEntities = new Map([
    ['&nbsp', ' '],
    ['&amp', '&'],
    ['&lt', '<'],
    ['&gt', '>'],
    ['&quot', '"']
  ]);

  for (const [entity, replacement] of malformedEntities) {
    // Only replace if not followed by alphanumeric (to avoid false positives)
    decoded = decoded.replace(new RegExp(escapeRegExp(entity) + '(?![a-zA-Z0-9])', 'g'), replacement);
  }

  return decoded;
}

/**
 * Escape special regex characters
 * Requirements: 2.2
 */
function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Enhanced text cleanup with quality improvement focus
 * Enhanced with advanced whitespace and line break processing
 * Requirements: 2.2, 2.3, 2.4
 */
export function enhancedTextCleanup(text: string, options: {
  role?: 'user' | 'assistant';
  preserveMarkdown?: boolean;
  aggressiveCleanup?: boolean;
} = {}): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let cleaned = text;

  // Step 1: Comprehensive HTML entity decoding
  cleaned = decodeHtmlEntities(cleaned);

  // Step 2: Enhanced whitespace processing based on content type
  cleaned = enhancedWhitespaceProcessing(cleaned, {
    ...(options.role && { role: options.role }),
    ...(options.preserveMarkdown !== undefined && { preserveFormatting: options.preserveMarkdown })
  });

  // Step 3: Enhanced quote processing (NEW - Requirements: 2.4)
  cleaned = enhancedQuoteProcessing(cleaned, {
    ...(options.role && { role: options.role }),
    aggressiveRemoval: options.role === 'user', // More aggressive for user messages
    preserveCodeQuotes: true
  });

  // Step 4: Role-specific cleanup
  if (options.role === 'user') {
    // User message specific cleanup
    cleaned = cleanupUserText(cleaned);
  } else if (options.role === 'assistant') {
    // Assistant message specific cleanup
    cleaned = cleanupAssistantText(cleaned, options.preserveMarkdown);
  }

  // Step 5: Aggressive cleanup if requested
  if (options.aggressiveCleanup) {
    cleaned = aggressiveTextCleanup(cleaned);
  }

  return cleaned.trim();
}

/**
 * Advanced quote processing for different content types
 * Handles various quote types and provides role-specific processing
 * Requirements: 2.4
 */
export function processQuotes(text: string, options: {
  role?: 'user' | 'assistant';
  removeUnnecessaryQuotes?: boolean;
  preserveInlineQuotes?: boolean;
  normalizeQuoteTypes?: boolean;
} = {}): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let processed = text;

  // Step 1: Normalize different quote types if requested
  if (options.normalizeQuoteTypes !== false) { // Default to true
    processed = normalizeQuoteTypes(processed);
  }

  // Step 2: Role-specific quote processing
  if (options.role === 'user') {
    processed = processUserQuotes(processed, options);
  } else if (options.role === 'assistant') {
    processed = processAssistantQuotes(processed, options);
  } else {
    // Generic quote processing
    processed = processGenericQuotes(processed, options);
  }

  return processed;
}

/**
 * Normalize different types of quotes to standard forms
 * Requirements: 2.4
 */
export function normalizeQuoteTypes(text: string): string {
  let normalized = text;

  // Normalize Unicode quotes to standard ASCII quotes
  const quoteMap = new Map([
    // Left/right single quotes → standard single quote
    ['\u2018', "'"], // '
    ['\u2019', "'"], // '
    ['\u201A', "'"], // ‚
    ['\u201B', "'"], // ‛

    // Left/right double quotes → standard double quote
    ['\u201C', '"'], // "
    ['\u201D', '"'], // "
    ['\u201E', '"'], // „
    ['\u201F', '"'], // ‟

    // Other quote-like characters
    ['\u2039', "'"], // ‹
    ['\u203A', "'"], // ›
    ['\u00AB', '"'], // «
    ['\u00BB', '"'], // »
  ]);

  for (const [unicode, standard] of quoteMap) {
    normalized = normalized.replace(new RegExp(escapeRegExp(unicode), 'g'), standard);
  }

  return normalized;
}

/**
 * Process quotes in user messages
 * More aggressive removal of unnecessary surrounding quotes
 * Requirements: 2.4
 */
function processUserQuotes(text: string, options: {
  removeUnnecessaryQuotes?: boolean;
  preserveInlineQuotes?: boolean;
} = {}): string {
  let processed = text;

  if (options.removeUnnecessaryQuotes !== false) { // Default to true
    processed = removeUnnecessarySurroundingQuotes(processed, 'user');
  }

  // Preserve inline quotes in user messages (they're usually intentional)
  if (options.preserveInlineQuotes !== false) { // Default to true
    // Don't remove quotes that appear to be part of the content
    // This is handled by the surrounding quote detection logic
  }

  return processed;
}

/**
 * Process quotes in assistant messages
 * More conservative approach, preserving intentional quotes
 * Requirements: 2.4
 */
function processAssistantQuotes(text: string, options: {
  removeUnnecessaryQuotes?: boolean;
  preserveInlineQuotes?: boolean;
} = {}): string {
  let processed = text;

  // Assistant messages are less likely to have unnecessary surrounding quotes
  // Be more conservative in removal
  if (options.removeUnnecessaryQuotes === true) { // Explicit opt-in for assistant
    processed = removeUnnecessarySurroundingQuotes(processed, 'assistant');
  }

  // Always preserve inline quotes in assistant messages
  // They're typically part of code examples, citations, etc.

  return processed;
}

/**
 * Generic quote processing for unknown content types
 * Requirements: 2.4
 */
function processGenericQuotes(text: string, options: {
  removeUnnecessaryQuotes?: boolean;
  preserveInlineQuotes?: boolean;
} = {}): string {
  let processed = text;

  if (options.removeUnnecessaryQuotes === true) { // Explicit opt-in for generic
    processed = removeUnnecessarySurroundingQuotes(processed, 'generic');
  }

  return processed;
}

/**
 * Remove unnecessary surrounding quotes with intelligent detection
 * Requirements: 2.4
 */
export function removeUnnecessarySurroundingQuotes(text: string, contentType: 'user' | 'assistant' | 'generic' = 'generic'): string {
  if (!text || text.length < 2) {
    return text;
  }

  let processed = text.trim();

  // Define quote pairs to check
  const quotePairs = [
    ['"', '"'],   // Double quotes
    ["'", "'"],   // Single quotes
    ['`', '`'],   // Backticks (but be careful with code)
  ];

  for (const [openQuote, closeQuote] of quotePairs) {
    if (processed.charAt(0) === openQuote && processed.charAt(processed.length - 1) === closeQuote) {
      // Check if removal is appropriate
      if (shouldRemoveQuotes(processed, openQuote, closeQuote, contentType)) {
        processed = processed.slice(1, -1);
        break; // Only remove one layer at a time
      }
    }
  }

  return processed;
}

/**
 * Determine if surrounding quotes should be removed
 * Requirements: 2.4
 */
function shouldRemoveQuotes(text: string, openQuote: string, closeQuote: string, contentType: 'user' | 'assistant' | 'generic'): boolean {
  const content = text.slice(1, -1); // Content without surrounding quotes

  // Don't remove if content is empty
  if (content.trim().length === 0) {
    return false;
  }

  // Don't remove backticks if content looks like code
  if (openQuote === '`') {
    // Check for code-like patterns
    if (/^[a-zA-Z_$][a-zA-Z0-9_$]*\s*[=\(\)\[\]{}]/.test(content) || // Variable/function patterns
      /[;{}()[\]]/.test(content) || // Code punctuation
      /^\s*(function|const|let|var|if|for|while)\s/.test(content)) { // Keywords
      return false;
    }
  }

  // Content-type specific rules
  switch (contentType) {
    case 'user':
      // More aggressive removal for user messages
      // Remove quotes unless they seem intentional

      // Don't remove if content contains the same quote type (nested quotes)
      // Special case: double-wrapping like ""Hello world"" should be preserved
      if (content.includes(openQuote)) {
        // Check if it's double-wrapping: content is entirely wrapped in the same quotes
        const trimmedContent = content.trim();
        if (trimmedContent.startsWith(openQuote) && trimmedContent.endsWith(closeQuote) &&
          trimmedContent.length > 2) {
          // This is double-wrapping like ""Hello world"" - preserve it as intentional emphasis
          return false;
        }
        return false;
      }

      // Don't remove if content starts/ends with punctuation that suggests intentional quoting
      if (/^[A-Z].*[.!?]$/.test(content.trim())) {
        // Looks like a complete quoted sentence - might be intentional
        return content.length > 20; // Only remove if reasonably long
      }

      return true; // Default to removal for user messages (including single characters)

    case 'assistant':
      // More conservative for assistant messages

      // Don't remove if content contains the same quote type
      if (content.includes(openQuote)) {
        return false;
      }

      // Don't remove if content looks like a citation or reference
      if (/^[A-Z][^.!?]*$/.test(content.trim()) && content.length < 50) {
        return false; // Might be a title or short citation
      }

      // Don't remove if content contains code-like patterns
      if (/[<>{}[\]()=;]/.test(content)) {
        return false;
      }

      // Only remove if content is clearly not meant to be quoted
      return content.length > 30 && !/^[A-Z].*[.!?]$/.test(content.trim());

    case 'generic':
    default:
      // Conservative approach for unknown content

      // Don't remove if content contains the same quote type
      if (content.includes(openQuote)) {
        return false;
      }

      // Only remove very obvious cases
      return content.length > 50 && !content.includes(openQuote) && !/[<>{}[\]()=;]/.test(content);
  }
}

/**
 * Enhanced quote processing with comprehensive analysis
 * Requirements: 2.4
 */
export function enhancedQuoteProcessing(text: string, options: {
  role?: 'user' | 'assistant';
  aggressiveRemoval?: boolean;
  preserveCodeQuotes?: boolean;
} = {}): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let processed = text;

  // Step 1: Normalize quote types
  processed = normalizeQuoteTypes(processed);

  // Step 2: Analyze content for quote context
  const quoteAnalysis = analyzeQuoteContext(processed);

  // Step 3: Apply role-specific processing
  processed = processQuotes(processed, {
    ...(options.role && { role: options.role }),
    removeUnnecessaryQuotes: options.aggressiveRemoval ?? (options.role === 'user'),
    preserveInlineQuotes: true,
    normalizeQuoteTypes: false // Already done
  });

  // Step 4: Preserve code quotes if requested
  if (options.preserveCodeQuotes !== false) { // Default to true
    processed = preserveCodeQuotes(processed, quoteAnalysis);
  }

  return processed;
}

/**
 * Analyze quote context in text
 * Requirements: 2.4
 */
function analyzeQuoteContext(text: string): {
  hasCodeBlocks: boolean;
  hasInlineCode: boolean;
  hasNestedQuotes: boolean;
  quoteTypes: string[];
} {
  return {
    hasCodeBlocks: /```[\s\S]*?```/.test(text),
    hasInlineCode: /`[^`]+`/.test(text),
    hasNestedQuotes: /["'][^"']*["'][^"']*["']/.test(text),
    quoteTypes: Array.from(new Set(text.match(/["'`]/g) || []))
  };
}

/**
 * Preserve quotes in code contexts
 * Requirements: 2.4
 */
function preserveCodeQuotes(text: string, analysis: { hasCodeBlocks: boolean; hasInlineCode: boolean }): string {
  if (!analysis.hasCodeBlocks && !analysis.hasInlineCode) {
    return text;
  }

  // This function would preserve quotes within code blocks
  // For now, return as-is since code quote preservation is complex
  // and should be handled by the markdown processing layer
  return text;
}

/**
 * User-specific text cleanup with enhanced line break processing
 * Requirements: 2.2, 2.3
 * Note: Quote processing is now handled in enhancedTextCleanup (Requirements: 2.4)
 */
function cleanupUserText(text: string): string {
  let cleaned = text;

  // Enhanced line break processing for user content
  // User messages typically have simpler formatting needs

  // Preserve intentional paragraph breaks
  cleaned = cleaned.replace(/\n\s*\n/g, '\n\n');

  // Remove excessive line breaks (more than 2 consecutive)
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

  // Clean up accidental line breaks in the middle of sentences
  // But preserve line breaks after punctuation
  cleaned = cleaned.replace(/([a-z,])\n([a-z])/g, '$1 $2');

  // Clean up line breaks at the beginning and end
  cleaned = cleaned.replace(/^\n+/, '').replace(/\n+$/, '');

  return cleaned;
}
/**
 * Assistant-specific text cleanup with enhanced quote and line break processing
 * Requirements: 2.2, 2.3, 2.4
 */
function cleanupAssistantText(text: string, preserveMarkdown: boolean = true): string {
  let cleaned = text;

  // Enhanced quote processing for assistant messages (more conservative)
  cleaned = enhancedQuoteProcessing(cleaned, {
    role: 'assistant',
    aggressiveRemoval: false, // Conservative for assistant messages
    preserveCodeQuotes: true
  });

  if (!preserveMarkdown) {
    // Remove markdown formatting if not preserving
    cleaned = cleaned.replace(/\*\*(.*?)\*\*/g, '$1'); // Bold
    cleaned = cleaned.replace(/\*(.*?)\*/g, '$1'); // Italic
    cleaned = cleaned.replace(/`(.*?)`/g, '$1'); // Inline code
  }

  // Enhanced line break processing for assistant content
  if (preserveMarkdown) {
    // Ensure proper spacing around code blocks
    cleaned = cleaned.replace(/```\n?/g, '\n```\n');
    cleaned = cleaned.replace(/\n```\n\n/g, '\n```\n');

    // Preserve intentional line breaks in lists
    cleaned = cleaned.replace(/\n(\s*[-*+•]\s)/g, '\n$1');
    cleaned = cleaned.replace(/\n(\s*\d+\.\s)/g, '\n$1');

    // Preserve line breaks around headers
    cleaned = cleaned.replace(/\n(#+\s)/g, '\n\n$1');
    cleaned = cleaned.replace(/(#+.*)\n/g, '$1\n\n');
  }

  // Remove excessive line breaks but preserve paragraph structure
  // Allow up to 2 consecutive line breaks for paragraph separation
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

  // Clean up line breaks at the beginning and end
  cleaned = cleaned.replace(/^\n+/, '').replace(/\n+$/, '');

  return cleaned;
}

/**
 * Aggressive text cleanup for problematic content
 * Requirements: 2.2
 */
function aggressiveTextCleanup(text: string): string {
  let cleaned = text;

  // Remove invisible characters
  cleaned = cleaned.replace(/[\u200B-\u200D\uFEFF]/g, ''); // Zero-width characters
  cleaned = cleaned.replace(/[\u00A0]/g, ' '); // Non-breaking space to regular space

  // Remove control characters except line breaks and tabs
  cleaned = cleaned.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  // Normalize Unicode
  if (typeof cleaned.normalize === 'function') {
    cleaned = cleaned.normalize('NFC');
  }

  return cleaned;
}

/**
 * Extract text content using multiple methods with fallback
 * Implements textContent → innerText → innerHTML processing order
 * Enhanced with markdown conversion integration for assistant messages
 * Requirements: 2.1, 2.6, 3.1-3.25
 */
export function extractTextContent(
  element: Element,
  options: ExtractionOptions = {}
): ExtractionResult {
  const startTime = performance.now();
  const originalLength = element.textContent?.length || 0;

  // Enable markdown preservation for assistant messages by default
  // This integrates with the existing extractAssistantMessage function
  const shouldPreserveMarkdown = options.preserveMarkdown !== false && 
    (options.role === 'assistant' || !options.role);

  // Create enhanced options for extraction methods
  const enhancedOptions: ExtractionOptions = {
    ...options,
    preserveMarkdown: shouldPreserveMarkdown,
    decodeEntities: options.decodeEntities !== false, // Default to true
    cleanupHtml: options.cleanupHtml !== false // Default to true
  };

  // Reorder extraction methods based on markdown preservation needs
  let methodsToTry = [...EXTRACTION_METHODS];
  
  // If markdown preservation is enabled, prioritize innerHTML_processed method
  if (shouldPreserveMarkdown) {
    methodsToTry = methodsToTry.sort((a, b) => {
      // Prioritize innerHTML_processed for markdown conversion
      if (a.name === 'innerHTML_processed') return -1;
      if (b.name === 'innerHTML_processed') return 1;
      return a.priority - b.priority;
    });
  }

  // Try each extraction method in priority order
  for (const method of methodsToTry) {
    try {
      DOMParsingLogger.logContentExtraction(
        (options.role as 'user' | 'assistant') || 'user', // Default to 'user' if role is not specified
        false, // Will be updated based on success
        method.name,
        0, // Will be updated with content length
        []
      );

      const content = method.extract(element, enhancedOptions);

      if (method.validate(content)) {
        let processedContent = content.trim();

        // Apply markdown conversion if enabled and content contains HTML
        // This avoids conflicts with existing exportToMarkdown function which handles final formatting
        if (shouldPreserveMarkdown && method.name === 'innerHTML_processed' && 
            processedContent.includes('<')) {
          try {
            const markdownContent = htmlToMarkdown(processedContent, {
              preserveCodeBlocks: true,
              useExistingBacktickHandling: true,
              enableTableConversion: true,
              chatgptContext: true
            });
            
            // Only use markdown conversion if it produces meaningful content
            if (markdownContent.trim().length > 0 && 
                markdownContent.trim() !== processedContent.trim()) {
              processedContent = markdownContent;
              
              // Log successful markdown conversion
              console.log(`Markdown conversion applied: ${processedContent.length} chars`);
            }
          } catch (markdownError) {
            console.warn('Markdown conversion failed, using original content:', markdownError);
            // Continue with original content
          }
        }

        // Enhanced quote processing based on role
        if (options.removeQuotes) {
          processedContent = enhancedQuoteProcessing(processedContent, {
            ...(options.role && { role: options.role }),
            aggressiveRemoval: options.role === 'user',
            preserveCodeQuotes: true
          });
        }

        const endTime = performance.now();
        const extractionTime = endTime - startTime;

        // Log successful extraction
        DOMParsingLogger.logContentExtraction(
          (options.role as 'user' | 'assistant') || 'user', // Default to 'user' if role is not specified
          true,
          method.name,
          processedContent.length,
          []
        );

        return {
          content: processedContent,
          method: method.name,
          success: true,
          metadata: {
            originalLength,
            processedLength: processedContent.length,
            extractionTime
          }
        };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.warn(`Extraction method '${method.name}' failed:`, errorMessage);

      // Log failed extraction
      DOMParsingLogger.logContentExtraction(
        (options.role as 'user' | 'assistant') || 'user', // Default to 'user' if role is not specified
        false,
        method.name,
        0,
        [errorMessage]
      );
    }
  }

  // All methods failed
  const endTime = performance.now();
  const extractionTime = endTime - startTime;

  return {
    content: '',
    method: 'all_failed',
    success: false,
    metadata: {
      originalLength,
      processedLength: 0,
      extractionTime
    }
  };
}

/**
 * Enhanced user message extraction with multiple fallback methods
 * Solves empty message return problem
 * Requirements: 2.1, 2.6
 */
export function extractUserMessageWithFallback(element: HTMLElement): string {
  try {
    // Try primary selector first (existing method)
    const contentElement = element.querySelector(SELECTORS.userContent);
    if (contentElement) {
      const result = extractTextContent(contentElement, {
        decodeEntities: true,
        removeQuotes: true,
        cleanupHtml: true,
        role: 'user'
      });

      if (result.success && result.content) {
        console.log(`User message extracted via primary selector using '${result.method}': ${result.content.length} chars`);
        return result.content;
      }
    }

    // Fallback: Try selector strategies for user content
    for (const strategy of SELECTOR_STRATEGIES) {
      const userContentSelectors = strategy.selectors.userContent;

      for (const selector of userContentSelectors) {
        try {
          const fallbackElement = element.querySelector(selector);
          if (fallbackElement) {
            const result = extractTextContent(fallbackElement, {
              decodeEntities: true,
              removeQuotes: true,
              cleanupHtml: true,
              role: 'user'
            });

            if (result.success && result.content) {
              console.log(`User message extracted via fallback selector '${selector}' using '${result.method}': ${result.content.length} chars`);
              return result.content;
            }
          }
        } catch (error) {
          console.warn(`Fallback selector '${selector}' failed:`, error);
        }
      }
    }

    // Final fallback: Try direct extraction from element
    const directResult = extractTextContent(element, {
      decodeEntities: true,
      removeQuotes: true,
      cleanupHtml: true,
      role: 'user'
    });

    if (directResult.success && directResult.content) {
      console.log(`User message extracted directly using '${directResult.method}': ${directResult.content.length} chars`);
      return directResult.content;
    }

    throw new Error('All user message extraction methods failed');

  } catch (error) {
    console.error('Failed to extract user message with fallback:', error);
    throw new Error(`User message extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Enhanced assistant message extraction with multiple fallback methods
 * Maintains existing memory efficiency optimizations
 * Requirements: 2.1, 2.6
 */
export function extractAssistantMessageWithFallback(element: HTMLElement): string {
  try {
    // Try primary method first (existing optimized implementation)
    try {
      const primaryResult = extractAssistantMessage(element);
      if (primaryResult && primaryResult.trim()) {
        console.log(`Assistant message extracted via primary method: ${primaryResult.length} chars`);
        return primaryResult;
      }
    } catch (primaryError) {
      console.warn('Primary assistant extraction failed, trying fallback methods:', primaryError);
    }

    // Fallback: Try selector strategies for assistant content
    for (const strategy of SELECTOR_STRATEGIES) {
      const assistantContentSelectors = strategy.selectors.assistantContent;

      for (const selector of assistantContentSelectors) {
        try {
          const fallbackElement = element.querySelector(selector);
          if (fallbackElement) {
            const result = extractTextContent(fallbackElement, {
              decodeEntities: true,
              preserveMarkdown: true,
              cleanupHtml: true,
              role: 'assistant'
            });

            if (result.success && result.content) {
              console.log(`Assistant message extracted via fallback selector '${selector}' using '${result.method}': ${result.content.length} chars`);
              return result.content;
            }
          }
        } catch (error) {
          console.warn(`Assistant fallback selector '${selector}' failed:`, error);
        }
      }
    }

    // Final fallback: Try direct extraction from element
    const directResult = extractTextContent(element, {
      decodeEntities: true,
      preserveMarkdown: true,
      cleanupHtml: true,
      role: 'assistant'
    });

    if (directResult.success && directResult.content) {
      console.log(`Assistant message extracted directly using '${directResult.method}': ${directResult.content.length} chars`);
      return directResult.content;
    }

    throw new Error('All assistant message extraction methods failed');

  } catch (error) {
    console.error('Failed to extract assistant message with fallback:', error);
    throw new Error(`Assistant message extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Extract user message content from a user message element
 * Enhanced with comprehensive fallback strategies and error handling
 * Requirements: 2.1, 2.5, 2.6
 */
export function extractUserMessage(element: HTMLElement): string {
  // Performance monitoring for extraction process
  ConversationPerformanceMonitor.start('extract_user_message');

  try {
    // Enhanced extraction with comprehensive fallback strategies
    const result = extractUserMessageEnhanced(element);

    const duration = ConversationPerformanceMonitor.end('extract_user_message');

    // Log successful extraction with performance metrics
    DOMParsingLogger.logContentExtraction(
      'user',
      true,
      'enhanced_extraction',
      result.length,
      []
    );

    console.log(`User message extracted successfully: ${result.length} chars in ${duration.toFixed(2)}ms`);
    return result;

  } catch (error) {
    ConversationPerformanceMonitor.end('extract_user_message');

    // Log failed extraction
    DOMParsingLogger.logContentExtraction(
      'user',
      false,
      'enhanced_extraction',
      0,
      [error instanceof Error ? error.message : 'Unknown error']
    );

    console.error('Failed to extract user message:', error);
    throw new Error(`User message extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Enhanced user message extraction with comprehensive fallback strategies
 * Implements multiple content selector strategies and extraction methods
 * Requirements: 2.1, 2.5, 2.6
 */
function extractUserMessageEnhanced(element: HTMLElement): string {
  const extractionAttempts: Array<{
    method: string;
    selector?: string;
    strategy?: string;
    success: boolean;
    content?: string;
    error?: string;
  }> = [];

  // Strategy 1: Primary selector (existing method with enhanced processing)
  try {
    const contentElement = element.querySelector(SELECTORS.userContent);
    if (!contentElement) {
      extractionAttempts.push({
        method: 'primary_selector',
        selector: SELECTORS.userContent,
        success: false,
        error: 'Primary selector element not found'
      });
    } else {
      // Early validation: Check for empty content immediately
      const rawContent = contentElement.textContent?.trim() || '';
      if (!rawContent) {
        throw new Error('User message content is empty');
      }

      const result = extractTextContent(contentElement, {
        decodeEntities: true,
        removeQuotes: true,
        cleanupHtml: true,
        role: 'user'
      });

      extractionAttempts.push({
        method: 'primary_selector',
        selector: SELECTORS.userContent,
        success: result.success,
        content: result.content,
        ...(result.success ? {} : { error: 'No valid content extracted' })
      });

      if (result.success && result.content) {
        console.log(`User message extracted via primary selector using '${result.method}': ${result.content.length} chars`);
        return result.content;
      }
    }
  } catch (error) {
    // Re-throw early validation errors immediately
    if (error instanceof Error && error.message === 'User message content is empty') {
      throw error;
    }

    extractionAttempts.push({
      method: 'primary_selector',
      selector: SELECTORS.userContent,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  // Strategy 2: Selector strategies fallback (enhanced with detailed logging)
  for (const strategy of SELECTOR_STRATEGIES) {
    const userContentSelectors = strategy.selectors.userContent;

    for (const selector of userContentSelectors) {
      try {
        const fallbackElement = element.querySelector(selector);
        if (!fallbackElement) {
          extractionAttempts.push({
            method: 'strategy_fallback',
            selector: selector,
            strategy: strategy.name,
            success: false,
            error: 'Selector element not found'
          });
          continue;
        }

        // Early validation: Check for empty content before processing
        const rawContent = fallbackElement.textContent?.trim() || '';
        if (!rawContent) {
          extractionAttempts.push({
            method: 'strategy_fallback',
            selector: selector,
            strategy: strategy.name,
            success: false,
            error: 'Element content is empty'
          });
          continue;
        }

        const result = extractTextContent(fallbackElement, {
          decodeEntities: true,
          removeQuotes: true,
          cleanupHtml: true,
          role: 'user'
        });

        extractionAttempts.push({
          method: 'strategy_fallback',
          selector: selector,
          strategy: strategy.name,
          success: result.success,
          content: result.content,
          ...(result.success ? {} : { error: 'No valid content extracted' })
        });

        if (result.success && result.content) {
          console.log(`User message extracted via strategy '${strategy.name}' selector '${selector}' using '${result.method}': ${result.content.length} chars`);
          return result.content;
        }
      } catch (error) {
        extractionAttempts.push({
          method: 'strategy_fallback',
          selector: selector,
          strategy: strategy.name,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  }

  // Strategy 3: Direct element extraction (last resort)
  try {
    // Early validation: Check element content before processing
    const rawContent = element.textContent?.trim() || '';
    if (!rawContent) {
      extractionAttempts.push({
        method: 'direct_extraction',
        success: false,
        error: 'Element content is empty'
      });
    } else {
      const directResult = extractTextContent(element, {
        decodeEntities: true,
        removeQuotes: true,
        cleanupHtml: true,
        role: 'user'
      });

      extractionAttempts.push({
        method: 'direct_extraction',
        success: directResult.success,
        content: directResult.content,
        ...(directResult.success ? {} : { error: 'No valid content extracted' })
      });

      if (directResult.success && directResult.content) {
        console.log(`User message extracted directly using '${directResult.method}': ${directResult.content.length} chars`);
        return directResult.content;
      }
    }
  } catch (error) {
    extractionAttempts.push({
      method: 'direct_extraction',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  // Strategy 4: Legacy extraction method (compatibility fallback)
  try {
    const legacyContent = extractUserMessageLegacy(element);
    if (legacyContent && legacyContent.trim()) {
      extractionAttempts.push({
        method: 'legacy_extraction',
        success: true,
        content: legacyContent
      });

      console.log(`User message extracted via legacy method: ${legacyContent.length} chars`);
      return legacyContent;
    } else {
      extractionAttempts.push({
        method: 'legacy_extraction',
        success: false,
        error: 'Legacy method returned empty content'
      });
    }
  } catch (error) {
    extractionAttempts.push({
      method: 'legacy_extraction',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  // All extraction methods failed - provide detailed error information
  const errorDetails = {
    totalAttempts: extractionAttempts.length,
    attemptsByMethod: extractionAttempts.reduce((acc, attempt) => {
      acc[attempt.method] = (acc[attempt.method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
    failureReasons: extractionAttempts.map(attempt => ({
      method: attempt.method,
      selector: attempt.selector,
      strategy: attempt.strategy,
      error: attempt.error
    })).filter(attempt => attempt.error)
  };

  console.error('All user message extraction methods failed:', errorDetails);

  throw new Error(`All user message extraction methods failed. Attempted ${extractionAttempts.length} methods: ${Object.keys(errorDetails.attemptsByMethod).join(', ')}`);
}

/**
 * Legacy user message extraction method for compatibility
 * Maintains existing error handling patterns
 * Requirements: 2.5
 */
function extractUserMessageLegacy(element: HTMLElement): string {
  const contentElement = element.querySelector(SELECTORS.userContent);
  if (!contentElement) {
    throw new Error('User message content element not found');
  }

  // Get text content and clean it up
  let content = contentElement.textContent?.trim() || '';

  if (!content) {
    throw new Error('User message content is empty');
  }

  // Enhanced quote processing for user messages
  content = enhancedQuoteProcessing(content, {
    role: 'user',
    aggressiveRemoval: true,
    preserveCodeQuotes: true
  });

  return content;
}

/**
 * Enhanced user message extraction with comprehensive content selector strategies
 * Provides detailed extraction metadata and performance metrics
 * Requirements: 2.1, 2.5, 2.6
 */
export function extractUserMessageWithDetailedFallback(element: HTMLElement): {
  content: string;
  extractionMethod: string;
  selector?: string;
  strategy?: string;
  performanceMetrics: {
    totalAttempts: number;
    successfulMethod: string;
    extractionTime: number;
  };
} {
  const startTime = performance.now();
  let totalAttempts = 0;

  // Enhanced extraction with detailed tracking
  const extractionMethods = [
    {
      name: 'primary_selector',
      execute: () => {
        const contentElement = element.querySelector(SELECTORS.userContent);
        if (!contentElement) return null;

        const result = extractTextContent(contentElement, {
          decodeEntities: true,
          removeQuotes: true,
          cleanupHtml: true,
          role: 'user'
        });

        return result.success ? {
          content: result.content,
          selector: SELECTORS.userContent
        } : null;
      }
    },
    {
      name: 'strategy_fallback',
      execute: () => {
        for (const strategy of SELECTOR_STRATEGIES) {
          for (const selector of strategy.selectors.userContent) {
            totalAttempts++;

            const fallbackElement = element.querySelector(selector);
            if (!fallbackElement) continue;

            const result = extractTextContent(fallbackElement, {
              decodeEntities: true,
              removeQuotes: true,
              cleanupHtml: true,
              role: 'user'
            });

            if (result.success && result.content) {
              return {
                content: result.content,
                selector: selector,
                strategy: strategy.name
              };
            }
          }
        }
        return null;
      }
    },
    {
      name: 'direct_extraction',
      execute: () => {
        const result = extractTextContent(element, {
          decodeEntities: true,
          removeQuotes: true,
          cleanupHtml: true,
          role: 'user'
        });

        return result.success ? {
          content: result.content
        } : null;
      }
    }
  ];

  for (const method of extractionMethods) {
    totalAttempts++;

    try {
      const result = method.execute();
      if (result && result.content) {
        const endTime = performance.now();

        return {
          content: result.content,
          extractionMethod: method.name,
          performanceMetrics: {
            totalAttempts,
            successfulMethod: method.name,
            extractionTime: endTime - startTime
          }
        };
      }
    } catch (error) {
      console.warn(`Extraction method '${method.name}' failed:`, error);
    }
  }

  throw new Error(`All user message extraction methods failed after ${totalAttempts} attempts`);
}
/**
 * Extract assistant message content from an assistant message element
 * Enhanced with comprehensive fallback strategies and improved markdown container detection
 * Maintains existing memory efficiency optimizations (pre-compiled regex, entityMap)
 * Requirements: 2.1, 2.6
 */
export function extractAssistantMessage(element: HTMLElement): string {
  // Performance monitoring for extraction process
  ConversationPerformanceMonitor.start('extract_assistant_message');

  try {
    // Enhanced extraction with comprehensive fallback strategies
    const result = extractAssistantMessageEnhanced(element);

    const duration = ConversationPerformanceMonitor.end('extract_assistant_message');

    // Log successful extraction with performance metrics
    DOMParsingLogger.logContentExtraction(
      'assistant',
      true,
      'enhanced_extraction',
      result.length,
      []
    );

    console.log(`Assistant message extracted successfully: ${result.length} chars in ${duration.toFixed(2)}ms`);
    return result;

  } catch (error) {
    ConversationPerformanceMonitor.end('extract_assistant_message');

    // Log failed extraction
    DOMParsingLogger.logContentExtraction(
      'assistant',
      false,
      'enhanced_extraction',
      0,
      [error instanceof Error ? error.message : 'Unknown error']
    );

    console.error('Failed to extract assistant message:', error);
    throw new Error(`Assistant message extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Enhanced assistant message extraction with comprehensive fallback strategies
 * Maintains existing memory efficiency optimizations while adding robust fallback detection
 * Requirements: 2.1, 2.6
 */
function extractAssistantMessageEnhanced(element: HTMLElement): string {
  const extractionAttempts: Array<{
    method: string;
    selector?: string;
    strategy?: string;
    success: boolean;
    content?: string;
    error?: string;
    paragraphCount?: number;
  }> = [];

  // Strategy 1: Primary method (existing optimized implementation with enhanced detection)
  try {
    const primaryResult = extractAssistantMessagePrimary(element);

    extractionAttempts.push({
      method: 'primary_optimized',
      selector: SELECTORS.markdownContainer,
      success: true,
      content: primaryResult.content,
      paragraphCount: primaryResult.paragraphCount
    });

    if (primaryResult.content && primaryResult.content.trim()) {
      console.log(`Assistant message extracted via primary method: ${primaryResult.content.length} chars from ${primaryResult.paragraphCount} paragraphs`);
      return primaryResult.content;
    }
  } catch (error) {
    extractionAttempts.push({
      method: 'primary_optimized',
      selector: SELECTORS.markdownContainer,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  // Strategy 2: Enhanced markdown container detection
  try {
    const enhancedResult = extractAssistantMessageEnhancedMarkdown(element);

    extractionAttempts.push({
      method: 'enhanced_markdown',
      success: enhancedResult.success,
      ...(enhancedResult.content && { content: enhancedResult.content }),
      ...(enhancedResult.selector && { selector: enhancedResult.selector }),
      ...(enhancedResult.paragraphCount && { paragraphCount: enhancedResult.paragraphCount }),
      ...(enhancedResult.success ? {} : { error: 'No valid markdown content found' })
    });

    if (enhancedResult.success && enhancedResult.content) {
      console.log(`Assistant message extracted via enhanced markdown detection using '${enhancedResult.selector}': ${enhancedResult.content.length} chars`);
      return enhancedResult.content;
    }
  } catch (error) {
    extractionAttempts.push({
      method: 'enhanced_markdown',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  // Strategy 3: Selector strategies fallback
  for (const strategy of SELECTOR_STRATEGIES) {
    const assistantContentSelectors = strategy.selectors.assistantContent;

    for (const selector of assistantContentSelectors) {
      try {
        const fallbackElement = element.querySelector(selector);
        if (fallbackElement) {
          const result = extractTextContent(fallbackElement, {
            decodeEntities: true,
            preserveMarkdown: true,
            cleanupHtml: true,
            role: 'assistant'
          });

          extractionAttempts.push({
            method: 'strategy_fallback',
            selector: selector,
            strategy: strategy.name,
            success: result.success,
            content: result.content,
            ...(result.success ? {} : { error: 'No valid content extracted' })
          });

          if (result.success && result.content) {
            console.log(`Assistant message extracted via strategy '${strategy.name}' selector '${selector}' using '${result.method}': ${result.content.length} chars`);
            return result.content;
          }
        } else {
          extractionAttempts.push({
            method: 'strategy_fallback',
            selector: selector,
            strategy: strategy.name,
            success: false,
            error: 'Selector element not found'
          });
        }
      } catch (error) {
        extractionAttempts.push({
          method: 'strategy_fallback',
          selector: selector,
          strategy: strategy.name,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  }

  // Strategy 4: Complex structure fallback (for complex message structures)
  try {
    const complexResult = extractAssistantMessageComplexStructure(element);

    extractionAttempts.push({
      method: 'complex_structure',
      success: complexResult.success,
      ...(complexResult.content && { content: complexResult.content }),
      ...(complexResult.success ? {} : { error: 'No valid complex structure content found' })
    });

    if (complexResult.success && complexResult.content) {
      console.log(`Assistant message extracted via complex structure analysis: ${complexResult.content.length} chars`);
      return complexResult.content;
    }
  } catch (error) {
    extractionAttempts.push({
      method: 'complex_structure',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  // Strategy 5: Direct element extraction (last resort)
  try {
    const directResult = extractTextContent(element, {
      decodeEntities: true,
      preserveMarkdown: true,
      cleanupHtml: true,
      role: 'assistant'
    });

    extractionAttempts.push({
      method: 'direct_extraction',
      success: directResult.success,
      content: directResult.content,
      ...(directResult.success ? {} : { error: 'No valid content extracted' })
    });

    if (directResult.success && directResult.content) {
      console.log(`Assistant message extracted directly using '${directResult.method}': ${directResult.content.length} chars`);
      return directResult.content;
    }
  } catch (error) {
    extractionAttempts.push({
      method: 'direct_extraction',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }

  // All extraction methods failed - provide detailed error information
  const errorDetails = {
    totalAttempts: extractionAttempts.length,
    attemptsByMethod: extractionAttempts.reduce((acc, attempt) => {
      acc[attempt.method] = (acc[attempt.method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
    failureReasons: extractionAttempts.map(attempt => ({
      method: attempt.method,
      selector: attempt.selector,
      strategy: attempt.strategy,
      error: attempt.error
    })).filter(attempt => attempt.error)
  };

  console.error('All assistant message extraction methods failed:', errorDetails);

  throw new Error(`All assistant message extraction methods failed. Attempted ${extractionAttempts.length} methods: ${Object.keys(errorDetails.attemptsByMethod).join(', ')}`);
}

/**
 * Primary assistant message extraction with existing memory optimizations
 * Maintains pre-compiled regex patterns and entityMap for performance
 * Requirements: 2.6
 */
function extractAssistantMessagePrimary(element: HTMLElement): {
  content: string;
  paragraphCount: number;
} {
  const markdownContainer = element.querySelector(SELECTORS.markdownContainer);
  if (!markdownContainer) {
    throw new Error('Assistant message markdown container not found');
  }

  // Find all content elements with data-start attribute (enhanced to include headings, tables, lists, semantic elements)
  const allContentElements = markdownContainer.querySelectorAll('p[data-start], h1[data-start], h2[data-start], h3[data-start], h4[data-start], h5[data-start], h6[data-start], table[data-start], ul[data-start], ol[data-start], div[data-start], section[data-start], article[data-start], li[data-start]');
  const allContentElementsArray = Array.from(allContentElements);

  // Filter out elements that are children of other elements that are also being processed
  const contentElements = allContentElementsArray.filter(element => {
    // Check if this element is contained within another element that's also in our selection
    for (const otherElement of allContentElementsArray) {
      if (otherElement !== element && otherElement.contains(element)) {
        // This element is a child of another element that's being processed
        // Skip it to avoid duplication
        return false;
      }
    }
    return true;
  }) as Element[];

  if (contentElements.length === 0) {
    throw new Error('No assistant message content elements found');
  }

  // Use the enhanced content extraction function
  const result = extractFromContentElements(contentElements);

  if (!result.content || !result.content.trim()) {
    throw new Error('No valid assistant message content found');
  }

  return {
    content: result.content,
    paragraphCount: result.elementCount
  };
}

/**
 * Enhanced markdown container detection with multiple fallback selectors
 * Requirements: 2.6
 */
function extractAssistantMessageEnhancedMarkdown(element: HTMLElement): {
  success: boolean;
  content?: string;
  selector?: string;
  paragraphCount?: number;
} {
  // Enhanced markdown container selectors
  const markdownSelectors = [
    '.markdown.prose',           // Primary
    '.markdown',                 // Fallback 1
    '.prose',                    // Fallback 2
    '[class*="markdown"]',       // Fallback 3
    '[class*="prose"]',          // Fallback 4
    'div:has(.markdown)',        // Fallback 5 (if supported)
    'div:has(.prose)'            // Fallback 6 (if supported)
  ];

  for (const selector of markdownSelectors) {
    try {
      // Skip :has() selectors if not supported
      if (selector.includes(':has(') && (typeof CSS === 'undefined' || !CSS.supports || !CSS.supports('selector(:has(div))'))) {
        continue;
      }

      const container = element.querySelector(selector);
      if (!container) continue;

      // Try multiple content detection strategies including headings, tables, and semantic elements
      const contentStrategies = [
        'p[data-start], h1[data-start], h2[data-start], h3[data-start], h4[data-start], h5[data-start], h6[data-start], table[data-start], ul[data-start], ol[data-start], div[data-start], section[data-start], article[data-start]',  // Primary: All elements with data-start
        'p, h1, h2, h3, h4, h5, h6, table, ul, ol, section, article',  // Fallback 1: All content elements
        'p[data-start]',           // Fallback 2: Original primary
        'p',                       // Fallback 3: Original fallback 1
        'div[data-start]',         // Fallback 4: Original fallback 2
        'div p',                   // Fallback 5: Original fallback 3
        '[data-start]'             // Fallback 6: Original fallback 4
      ];

      for (const contentSelector of contentStrategies) {
        const contentElements = container.querySelectorAll(contentSelector);

        if (contentElements.length > 0) {
          const result = extractFromContentElements(contentElements);
          if (result.content && result.content.trim()) {
            return {
              success: true,
              content: result.content,
              selector: `${selector} > ${contentSelector}`,
              paragraphCount: result.elementCount
            };
          }
        }
      }

      // If no paragraphs found, try direct text extraction from container
      const directResult = extractTextContent(container, {
        decodeEntities: true,
        preserveMarkdown: true,
        cleanupHtml: true,
        role: 'assistant'
      });

      if (directResult.success && directResult.content) {
        return {
          success: true,
          content: directResult.content,
          selector: selector,
          paragraphCount: 1
        };
      }
    } catch (error) {
      console.warn(`Enhanced markdown detection failed for selector '${selector}':`, error);
    }
  }

  return { success: false };
}

/**
 * Extract content from paragraphs with memory-efficient processing
 * Maintains existing optimization patterns
 * Requirements: 2.6
 */
function extractFromParagraphs(paragraphs: NodeListOf<Element>): {
  content: string;
  paragraphCount: number;
} {
  // Use array join for better memory efficiency (existing optimization)
  const textParts: string[] = new Array(paragraphs.length);
  let validParts = 0;

  // Pre-compile regex patterns for better performance (existing optimization)
  const brTagRegex = /<br\s*\/?>/gi;
  const htmlTagRegex = /<[^>]*>/g;
  const entityMap = new Map([
    ['&nbsp;', ' '],
    ['&amp;', '&'],
    ['&lt;', '<'],
    ['&gt;', '>'],
    ['&quot;', '"'],
    ['&#39;', "'"],
    ['&#x27;', "'"],
    ['&#x2F;', '/']
  ]);

  paragraphs.forEach((paragraph, index) => {
    try {
      let text = paragraph.innerHTML;

      // Convert <br> tags to line breaks
      text = text.replace(brTagRegex, '\n');

      // Remove HTML tags while preserving content
      text = text.replace(htmlTagRegex, '');

      // Clean up whitespace and decode HTML entities efficiently
      text = text.trim();

      // Use Map for faster entity replacement (existing optimization)
      for (const [entity, replacement] of entityMap) {
        text = text.replace(new RegExp(entity, 'g'), replacement);
      }

      if (text) {
        textParts[validParts] = text;
        validParts++;
      }
    } catch (error) {
      console.warn(`Failed to process paragraph ${index}:`, error);
    }
  });

  return {
    content: validParts > 0 ? textParts.slice(0, validParts).join('\n\n') : '',
    paragraphCount: validParts
  };
}

/**
 * Enhanced HTML table element to Markdown table format conversion
 * Requirements: 3.21, 3.22, 3.23, 3.24, 3.25
 * 
 * Enhanced for Task 3.8 with improved:
 * - Header detection (th elements, thead/tbody structure)
 * - Cell content processing with HTML element preservation
 * - Special character escaping and entity handling
 * - Integration with extractFromContentElements function
 */
function convertTableToMarkdown(tableElement: Element): string {
  try {
    const rows = tableElement.querySelectorAll('tr');
    if (rows.length === 0) {
      console.warn('Table element contains no rows');
      return '';
    }

    const tableRows: Array<{ content: string; isHeader: boolean }> = [];
    let hasExplicitHeaders = false;

    // Enhanced header detection
    const hasTheadSection = tableElement.querySelector('thead') !== null;
    const hasTbodySection = tableElement.querySelector('tbody') !== null;
    const hasThElements = tableElement.querySelector('th') !== null;
    hasExplicitHeaders = hasTheadSection || hasTbodySection || hasThElements;

    // Process each row with enhanced logic
    rows.forEach((row, rowIndex) => {
      const cells = row.querySelectorAll('td, th');
      const cellTexts: string[] = [];

      // Enhanced header row detection
      const isInThead = row.closest('thead') !== null;
      const containsThElements = row.querySelector('th') !== null;
      const isHeaderRow = isInThead || containsThElements || (!hasExplicitHeaders && rowIndex === 0);

      // Process each cell with enhanced content handling
      cells.forEach(cell => {
        const processedContent = processTableCellContentFromElement(cell);
        cellTexts.push(processedContent);
      });

      if (cellTexts.length > 0) {
        // Format as Markdown table row
        const markdownRow = `| ${cellTexts.join(' | ')} |`;
        tableRows.push({ content: markdownRow, isHeader: isHeaderRow });
      }
    });

    if (tableRows.length === 0) {
      console.warn('No valid table rows processed');
      return '';
    }

    // Generate final Markdown table with proper header handling
    return generateFinalMarkdownTable(tableRows, hasExplicitHeaders);

  } catch (error) {
    console.error('Enhanced table element conversion failed:', error);
    // Fallback to basic conversion
    return fallbackElementTableConversion(tableElement);
  }
}

/**
 * Process table cell content from DOM element with comprehensive handling
 * Requirements: 3.24, 3.25 - Enhanced cell content processing
 */
function processTableCellContentFromElement(cell: Element): string {
  try {
    let cellContent = cell.innerHTML;

    // Step 1: Preserve important HTML formatting before removing tags
    cellContent = cellContent
      .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
      .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
      .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
      .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
      .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
      .replace(/<a[^>]*href=["']([^"']*)["'][^>]*>(.*?)<\/a>/gi, '[$2]($1)');

    // Step 2: Handle line breaks and newlines (Requirement 3.25)
    cellContent = cellContent
      .replace(/<br\s*\/?>/gi, ' ') // Convert <br> to spaces
      .replace(/\r?\n/g, ' ') // Convert newlines to spaces
      .replace(/\s+/g, ' '); // Normalize whitespace

    // Step 3: Remove remaining HTML tags
    cellContent = cellContent.replace(/<[^>]*>/g, '');

    // Step 4: Decode HTML entities
    cellContent = decodeTableCellEntities(cellContent);

    // Step 5: Escape special characters (Requirement 3.24)
    cellContent = cellContent
      .replace(/\|/g, '\\|') // Escape pipe characters
      .trim();

    // Step 6: Ensure non-empty cells
    return cellContent || ' '; // Use single space for empty cells

  } catch (error) {
    console.warn('Cell content processing failed, using fallback:', error);
    // Fallback to basic text content
    const textContent = cell.textContent || '';
    return textContent.replace(/\|/g, '\\|').trim() || ' ';
  }
}

/**
 * Generate final Markdown table from processed rows
 * Requirements: 3.21, 3.22, 3.23 - Table structure generation
 */
function generateFinalMarkdownTable(tableRows: Array<{ content: string; isHeader: boolean }>, hasExplicitHeaders: boolean): string {
  const result: string[] = [];
  let headerProcessed = false;

  for (let i = 0; i < tableRows.length; i++) {
    const row = tableRows[i];
    if (!row) continue; // Skip undefined rows
    
    result.push(row.content);

    // Add separator row after header
    const shouldAddSeparator = !headerProcessed && (
      i === 0 || // Always add separator after first row
      (hasExplicitHeaders && row.isHeader) // Or after explicit header rows
    );

    if (shouldAddSeparator) {
      // Extract column count from the row
      const pipeMatches = row.content.match(/\|/g);
      const columnCount = pipeMatches ? pipeMatches.length - 1 : 1;
      const separatorCells = Array(columnCount).fill('---');
      const separatorRow = `| ${separatorCells.join(' | ')} |`;
      result.push(separatorRow);
      headerProcessed = true;
    }
  }

  return result.join('\n');
}

/**
 * Fallback table conversion for DOM elements when enhanced processing fails
 */
function fallbackElementTableConversion(tableElement: Element): string {
  try {
    console.warn('Using fallback DOM element table conversion');
    
    const rows = tableElement.querySelectorAll('tr');
    const tableRows: string[] = [];

    rows.forEach((row, rowIndex) => {
      const cells = row.querySelectorAll('td, th');
      const cellTexts: string[] = [];

      cells.forEach(cell => {
        let cellText = cell.textContent || '';
        cellText = cellText
          .replace(/\|/g, '\\|') // Escape pipes
          .replace(/\s+/g, ' ') // Normalize whitespace
          .trim();
        cellTexts.push(cellText || ' ');
      });

      if (cellTexts.length > 0) {
        tableRows.push(`| ${cellTexts.join(' | ')} |`);
        
        // Add separator after first row
        if (rowIndex === 0) {
          const separators = cellTexts.map(() => '---');
          tableRows.push(`| ${separators.join(' | ')} |`);
        }
      }
    });

    return tableRows.join('\n');

  } catch (fallbackError) {
    console.error('Fallback DOM element table conversion failed:', fallbackError);
    return ''; // Return empty string as last resort
  }
}

/**
 * Extract content from various content elements (headings, paragraphs, tables, lists) with memory-efficient processing
 * Enhanced version of extractFromParagraphs to handle all content types
 * Requirements: 2.6
 */
function extractFromContentElements(elements: NodeListOf<Element> | Element[]): {
  content: string;
  elementCount: number;
} {
  // Convert to array if NodeListOf<Element>
  const elementsArray = Array.isArray(elements) ? elements : Array.from(elements);
  // Use array join for better memory efficiency (existing optimization)
  const textParts: string[] = new Array(elementsArray.length);
  let validParts = 0;

  elementsArray.forEach((element, index) => {
    try {
      let text = '';

      // Handle different element types with integrated markdown conversion
      const tagName = element.tagName.toLowerCase();

      if (tagName === 'table') {
        // Use existing table conversion function (already markdown-compatible)
        text = convertTableToMarkdown(element);
      } else {
        // Use integrated HTML to Markdown conversion for all other elements
        // This replaces the manual processing with comprehensive markdown conversion
        try {
          const elementHtml = element.outerHTML;
          text = htmlToMarkdown(elementHtml, {
            preserveCodeBlocks: true,
            useExistingBacktickHandling: true,
            enableTableConversion: true
          });

          // If markdown conversion produces empty result, fallback to legacy method
          if (!text || text.trim().length === 0) {
            throw new Error('Markdown conversion produced empty result');
          }

          // Clean up any extra whitespace from markdown conversion
          text = text.trim();

        } catch (markdownError) {
          console.warn(`Markdown conversion failed for element ${index}, using fallback:`, markdownError);
          
          // Fallback to legacy processing for compatibility
          if (['ul', 'ol'].includes(tagName)) {
            // For lists, extract list items with proper formatting
            const listItems = element.querySelectorAll('li');
            const itemTexts: string[] = [];

            listItems.forEach((item, itemIndex) => {
              let itemText = item.innerHTML;
              itemText = itemText.replace(/<br\s*\/?>/gi, '\n');
              itemText = itemText.replace(/<[^>]*>/g, '');
              itemText = itemText.trim();

              // Clean up entities using legacy method
              const entityMap = new Map([
                ['&nbsp;', ' '],
                ['&amp;', '&'],
                ['&lt;', '<'],
                ['&gt;', '>'],
                ['&quot;', '"'],
                ['&#39;', "'"],
                ['&#x27;', "'"],
                ['&#x2F;', '/']
              ]);

              for (const [entity, replacement] of entityMap) {
                itemText = itemText.replace(new RegExp(entity, 'g'), replacement);
              }

              if (itemText) {
                const prefix = tagName === 'ol' ? `${itemIndex + 1}. ` : '- ';
                itemTexts.push(prefix + itemText);
              }
            });

            text = itemTexts.join('\n');
          } else {
            // For other elements, use legacy innerHTML processing
            text = element.innerHTML;
            text = text.replace(/<br\s*\/?>/gi, '\n');
            text = text.replace(/<[^>]*>/g, '');
            text = text.trim();

            // Legacy entity cleanup
            const entityMap = new Map([
              ['&nbsp;', ' '],
              ['&amp;', '&'],
              ['&lt;', '<'],
              ['&gt;', '>'],
              ['&quot;', '"'],
              ['&#39;', "'"],
              ['&#x27;', "'"],
              ['&#x2F;', '/']
            ]);

            for (const [entity, replacement] of entityMap) {
              text = text.replace(new RegExp(entity, 'g'), replacement);
            }

            // Add appropriate formatting for headings
            if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tagName)) {
              const level = parseInt(tagName.charAt(1));
              const prefix = '#'.repeat(level) + ' ';
              text = prefix + text;
            }
          }
        }
      }

      if (text && text.trim()) {
        textParts[validParts] = text.trim();
        validParts++;
      }
    } catch (error) {
      console.warn(`Failed to process element ${index} (${element.tagName}):`, error);
    }
  });

  return {
    content: validParts > 0 ? textParts.slice(0, validParts).join('\n\n') : '',
    elementCount: validParts
  };
}

/**
 * Extract assistant message from complex structures
 * Handles nested elements and complex DOM hierarchies
 * Requirements: 2.6
 */
function extractAssistantMessageComplexStructure(element: HTMLElement): {
  success: boolean;
  content?: string;
} {
  // Complex structure detection strategies
  const complexSelectors = [
    // Nested content structures
    'div > div > p',
    'div > div > div > p',
    'article p',
    'section p',

    // Content with specific attributes
    '[data-content] p',
    '[data-message-content] p',
    '[role="article"] p',

    // Fallback to any text-containing elements
    'div:not(:empty)',
    'span:not(:empty)',
    'p:not(:empty)'
  ];

  for (const selector of complexSelectors) {
    try {
      const elements = element.querySelectorAll(selector);
      if (elements.length === 0) continue;

      // Filter elements that actually contain meaningful text
      const meaningfulElements = Array.from(elements).filter(el => {
        const text = el.textContent?.trim() || '';
        return text.length > 5; // Minimum meaningful content length
      });

      if (meaningfulElements.length > 0) {
        const result = extractFromParagraphs(meaningfulElements as unknown as NodeListOf<Element>);
        if (result.content && result.content.trim()) {
          return {
            success: true,
            content: result.content
          };
        }
      }
    } catch (error) {
      console.warn(`Complex structure extraction failed for selector '${selector}':`, error);
    }
  }

  return { success: false };
}

/**
 * Extract message role from a message element with comprehensive fallback strategies
 * Enhanced with data attributes, class names, content-based heuristic detection, and parent role inheritance
 * Requirements: 1.1, 1.2
 */
export function extractMessageRole(element: HTMLElement): 'user' | 'assistant' | null {
  // Strategy 1: Primary data attribute detection (highest priority)
  const dataRole = element.getAttribute('data-message-author-role');
  if (dataRole === 'user' || dataRole === 'assistant') {
    return dataRole;
  }

  // Strategy 2: Alternative data attributes
  const messageRole = element.getAttribute('data-role') || element.getAttribute('role');
  if (messageRole === 'user' || messageRole === 'assistant') {
    return messageRole;
  }

  // Strategy 3: Test ID based detection (multiple patterns)
  const testId = element.getAttribute('data-testid');
  if (testId) {
    // User patterns
    if (testId.includes('user') || testId.includes('human') || testId.includes('input')) {
      return 'user';
    }
    // Assistant patterns
    if (testId.includes('bot') || testId.includes('assistant') || testId.includes('ai') || testId.includes('response')) {
      return 'assistant';
    }
  }

  // Strategy 4: Class name based detection (comprehensive patterns)
  const className = element.className.toLowerCase();

  // User class patterns
  if (className.includes('user') || className.includes('human') ||
    className.includes('input-message') || className.includes('user-message') ||
    className.includes('from-user') || className.includes('message-user')) {
    return 'user';
  }

  // Assistant class patterns
  if (className.includes('assistant') || className.includes('bot') ||
    className.includes('ai') || className.includes('response') ||
    className.includes('assistant-message') || className.includes('bot-message') ||
    className.includes('from-assistant') || className.includes('message-assistant')) {
    return 'assistant';
  }

  // Strategy 5: Content-based heuristic detection
  const heuristicRole = detectRoleHeuristically(element);
  if (heuristicRole) {
    return heuristicRole;
  }

  // Strategy 6: Parent element role inheritance
  const parentRole = extractRoleFromParent(element);
  if (parentRole) {
    return parentRole;
  }

  // Strategy 7: Sibling context analysis
  const siblingRole = extractRoleFromSiblings(element);
  if (siblingRole) {
    return siblingRole;
  }

  // Strategy 8: DOM structure position analysis (only if element has meaningful content)
  const textContent = element.textContent?.trim() || '';
  if (textContent.length > 0) {
    const positionRole = detectRoleByPosition(element);
    if (positionRole) {
      return positionRole;
    }
  }

  return null;
}

/**
 * Detect message role using comprehensive heuristic analysis
 * Analyzes content structure, layout patterns, and content characteristics
 * Requirements: 1.1, 1.2
 */
export function detectRoleHeuristically(element: HTMLElement): 'user' | 'assistant' | null {
  // Content-based detection (highest confidence heuristics)

  // User-specific content indicators
  const userContentSelectors = [
    '.whitespace-pre-wrap',
    '[contenteditable]',
    '.user-input',
    '.input-text',
    'textarea',
    '.message-input'
  ];

  for (const selector of userContentSelectors) {
    if (element.querySelector(selector)) {
      return 'user';
    }
  }

  // Assistant-specific content indicators
  const assistantContentSelectors = [
    '.markdown',
    '.prose',
    '.response-content',
    '.ai-response',
    '.bot-response',
    '.assistant-content'
  ];

  for (const selector of assistantContentSelectors) {
    if (element.querySelector(selector)) {
      return 'assistant';
    }
  }

  // Code block detection (usually assistant responses)
  const hasCodeBlocks = element.querySelector('pre, code, .code-block, .highlight');
  if (hasCodeBlocks) {
    return 'assistant';
  }

  // Layout-based detection
  const flexClasses = element.className.toLowerCase();

  // User layout patterns (typically right-aligned or end-aligned)
  if (flexClasses.includes('items-end') || flexClasses.includes('text-right') ||
    flexClasses.includes('justify-end') || flexClasses.includes('ml-auto') ||
    flexClasses.includes('flex-row-reverse')) {
    return 'user';
  }

  // Assistant layout patterns (typically left-aligned or start-aligned)
  if (flexClasses.includes('items-start') || flexClasses.includes('text-left') ||
    flexClasses.includes('justify-start') || flexClasses.includes('mr-auto')) {
    return 'assistant';
  }

  // Content length and complexity heuristics (only for elements with substantial content)
  const textContent = element.textContent?.trim() || '';

  // Only apply content-based heuristics if there's meaningful content
  if (textContent.length < 5) {
    return null; // Too little content to make a reliable determination
  }

  // Very short messages are more likely to be user inputs
  if (textContent.length >= 5 && textContent.length < 50 && !hasCodeBlocks) {
    // Check if it looks like a simple question or command
    if (textContent.endsWith('?') ||
      textContent.toLowerCase().startsWith('what') ||
      textContent.toLowerCase().startsWith('how') ||
      textContent.toLowerCase().startsWith('why') ||
      textContent.toLowerCase().startsWith('can you') ||
      textContent.toLowerCase().startsWith('please')) {
      return 'user';
    }
  }

  // Long, structured content with multiple paragraphs is more likely assistant
  if (textContent.length > 200) {
    const paragraphs = textContent.split('\n\n').filter(p => p.trim().length > 0);
    if (paragraphs.length > 2) {
      return 'assistant';
    }
  }

  // HTML structure analysis
  const hasStructuredContent = element.querySelector('ul, ol, h1, h2, h3, h4, h5, h6, blockquote, table');
  if (hasStructuredContent) {
    return 'assistant';
  }

  // Avatar or icon detection
  const hasUserAvatar = element.querySelector('.user-avatar, .human-avatar, [alt*="user"], [alt*="human"]');
  if (hasUserAvatar) {
    return 'user';
  }

  const hasAssistantAvatar = element.querySelector('.bot-avatar, .ai-avatar, .assistant-avatar, [alt*="bot"], [alt*="ai"], [alt*="assistant"]');
  if (hasAssistantAvatar) {
    return 'assistant';
  }

  // Background color or styling heuristics
  const computedStyle = window.getComputedStyle(element);
  const backgroundColor = computedStyle.backgroundColor;

  // Different background colors often indicate different message types
  // This is a weak heuristic but can be useful as a last resort
  if (backgroundColor && backgroundColor !== 'rgba(0, 0, 0, 0)' && backgroundColor !== 'transparent') {
    // If element has a distinct background, try to determine role based on position
    const rect = element.getBoundingClientRect();
    const viewportWidth = window.innerWidth;

    // Elements positioned more to the right might be user messages
    if (rect.left > viewportWidth * 0.6) {
      return 'user';
    }
    // Elements positioned more to the left might be assistant messages
    if (rect.left < viewportWidth * 0.4) {
      return 'assistant';
    }
  }

  return null;
}

/**
 * Extract role from parent elements with comprehensive inheritance strategies
 * Traverses up the DOM tree to find role indicators in parent elements
 * Requirements: 1.1, 1.2
 */
export function extractRoleFromParent(element: HTMLElement): 'user' | 'assistant' | null {
  let parent = element.parentElement;
  let depth = 0;
  const maxDepth = 5; // Increased depth for better coverage

  while (parent && depth < maxDepth) {
    // Strategy 1: Primary data attributes
    const parentDataRole = parent.getAttribute('data-message-author-role');
    if (parentDataRole === 'user' || parentDataRole === 'assistant') {
      return parentDataRole;
    }

    // Strategy 2: Alternative data attributes
    const parentRole = parent.getAttribute('data-role') || parent.getAttribute('role');
    if (parentRole === 'user' || parentRole === 'assistant') {
      return parentRole;
    }

    // Strategy 3: Message ID patterns
    const parentMessageId = parent.getAttribute('data-message-id');
    if (parentMessageId) {
      // Some implementations include role in message ID
      if (parentMessageId.includes('user') || parentMessageId.includes('human')) {
        return 'user';
      }
      if (parentMessageId.includes('assistant') || parentMessageId.includes('bot') || parentMessageId.includes('ai')) {
        return 'assistant';
      }
    }

    // Strategy 4: Test ID patterns
    const parentTestId = parent.getAttribute('data-testid');
    if (parentTestId) {
      // User patterns
      if (parentTestId.includes('user') || parentTestId.includes('human') || parentTestId.includes('input')) {
        return 'user';
      }
      // Assistant patterns
      if (parentTestId.includes('bot') || parentTestId.includes('assistant') ||
        parentTestId.includes('ai') || parentTestId.includes('response')) {
        return 'assistant';
      }
    }

    // Strategy 5: Comprehensive class name patterns
    const parentClassName = parent.className.toLowerCase();

    // User class patterns
    if (parentClassName.includes('user-message') || parentClassName.includes('user-content') ||
      parentClassName.includes('human-message') || parentClassName.includes('input-message') ||
      parentClassName.includes('from-user') || parentClassName.includes('message-user') ||
      parentClassName.includes('user-bubble') || parentClassName.includes('user-chat')) {
      return 'user';
    }

    // Assistant class patterns
    if (parentClassName.includes('assistant-message') || parentClassName.includes('bot-message') ||
      parentClassName.includes('ai-message') || parentClassName.includes('response-message') ||
      parentClassName.includes('from-assistant') || parentClassName.includes('message-assistant') ||
      parentClassName.includes('bot-bubble') || parentClassName.includes('ai-chat') ||
      parentClassName.includes('assistant-content') || parentClassName.includes('bot-content')) {
      return 'assistant';
    }

    // Strategy 6: Container-specific patterns
    if (parentClassName.includes('conversation-turn') || parentClassName.includes('message-turn')) {
      // Look for nested role indicators
      const nestedRole = parent.querySelector('[data-message-author-role], [data-role], [role]');
      if (nestedRole) {
        const nestedRoleValue = nestedRole.getAttribute('data-message-author-role') ||
          nestedRole.getAttribute('data-role') ||
          nestedRole.getAttribute('role');
        if (nestedRoleValue === 'user' || nestedRoleValue === 'assistant') {
          return nestedRoleValue;
        }
      }
    }

    // Strategy 7: Layout-based inheritance
    if (parentClassName.includes('items-end') || parentClassName.includes('justify-end') ||
      parentClassName.includes('text-right') || parentClassName.includes('ml-auto')) {
      return 'user';
    }

    if (parentClassName.includes('items-start') || parentClassName.includes('justify-start') ||
      parentClassName.includes('text-left') || parentClassName.includes('mr-auto')) {
      return 'assistant';
    }

    // Strategy 8: Content-based parent analysis
    if (parent.querySelector('.whitespace-pre-wrap, [contenteditable]')) {
      return 'user';
    }

    if (parent.querySelector('.markdown, .prose, pre, code')) {
      return 'assistant';
    }

    parent = parent.parentElement;
    depth++;
  }

  return null;
}

/**
 * Extract role from sibling elements for context analysis
 * Enhanced with comprehensive sibling pattern analysis
 * Requirements: 1.1, 1.2
 */
export function extractRoleFromSiblings(element: HTMLElement): 'user' | 'assistant' | null {
  const parent = element.parentElement;
  if (!parent) return null;

  const siblings = Array.from(parent.children) as HTMLElement[];
  const elementIndex = siblings.indexOf(element);

  // Strategy 1: Check immediate previous sibling for alternating pattern
  if (elementIndex > 0) {
    const prevSibling = siblings[elementIndex - 1];
    if (prevSibling instanceof HTMLElement) {
      // Avoid infinite recursion by using direct attribute check
      const prevRole = prevSibling.getAttribute('data-message-author-role') as 'user' | 'assistant' | null;
      if (prevRole === 'user' || prevRole === 'assistant') {
        // Assume alternating pattern: if previous was user, this might be assistant
        return prevRole === 'user' ? 'assistant' : 'user';
      }
    }
  }

  // Strategy 2: Check immediate next sibling for context
  if (elementIndex < siblings.length - 1) {
    const nextSibling = siblings[elementIndex + 1];
    if (nextSibling instanceof HTMLElement) {
      // Avoid infinite recursion by using direct attribute check
      const nextRole = nextSibling.getAttribute('data-message-author-role') as 'user' | 'assistant' | null;
      if (nextRole === 'user' || nextRole === 'assistant') {
        // Assume alternating pattern: if next is assistant, this might be user
        return nextRole === 'assistant' ? 'user' : 'assistant';
      }
    }
  }

  // Strategy 3: Look at broader sibling context (2-3 siblings away)
  for (let offset = 2; offset <= 3; offset++) {
    // Check siblings before
    if (elementIndex >= offset) {
      const distantPrevSibling = siblings[elementIndex - offset];
      if (distantPrevSibling instanceof HTMLElement) {
        const distantPrevRole = distantPrevSibling.getAttribute('data-message-author-role') as 'user' | 'assistant' | null;
        if (distantPrevRole === 'user' || distantPrevRole === 'assistant') {
          // If we found a role 2-3 positions back, assume alternating pattern
          const stepsBack = offset;
          return stepsBack % 2 === 0 ? distantPrevRole : (distantPrevRole === 'user' ? 'assistant' : 'user');
        }
      }
    }

    // Check siblings after
    if (elementIndex + offset < siblings.length) {
      const distantNextSibling = siblings[elementIndex + offset];
      if (distantNextSibling instanceof HTMLElement) {
        const distantNextRole = distantNextSibling.getAttribute('data-message-author-role') as 'user' | 'assistant' | null;
        if (distantNextRole === 'user' || distantNextRole === 'assistant') {
          // If we found a role 2-3 positions ahead, assume alternating pattern
          const stepsAhead = offset;
          return stepsAhead % 2 === 0 ? distantNextRole : (distantNextRole === 'user' ? 'assistant' : 'user');
        }
      }
    }
  }

  // Strategy 4: Analyze overall sibling pattern
  const siblingRoles = siblings
    .map(sibling => sibling.getAttribute('data-message-author-role'))
    .filter((role): role is 'user' | 'assistant' => role === 'user' || role === 'assistant');

  if (siblingRoles.length >= 2) {
    // Check if there's a clear alternating pattern
    let isAlternating = true;
    for (let i = 1; i < siblingRoles.length; i++) {
      if (siblingRoles[i] === siblingRoles[i - 1]) {
        isAlternating = false;
        break;
      }
    }

    if (isAlternating) {
      // Determine what role this element should have based on its position
      const rolesBeforeElement = siblingRoles.slice(0, elementIndex);
      if (rolesBeforeElement.length > 0) {
        const lastKnownRole = rolesBeforeElement[rolesBeforeElement.length - 1];
        return lastKnownRole === 'user' ? 'assistant' : 'user';
      }
    }
  }

  return null;
}

/**
 * Detect message role based on DOM position and layout analysis
 * Analyzes element positioning, viewport location, and structural patterns
 * Only returns a role when there's strong positional evidence
 * Requirements: 1.1, 1.2
 */
export function detectRoleByPosition(element: HTMLElement): 'user' | 'assistant' | null {
  try {
    // Only apply position-based detection if element has meaningful dimensions
    const rect = element.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) {
      return null; // Element too small to make reliable position-based determination
    }

    // Strategy 1: Viewport position analysis (more conservative thresholds)
    const viewportWidth = window.innerWidth;

    // Elements positioned very significantly to the right are often user messages
    if (rect.left > viewportWidth * 0.8) {
      return 'user';
    }

    // Elements positioned very significantly to the left are often assistant messages
    if (rect.right < viewportWidth * 0.2) {
      return 'assistant';
    }

    // Strategy 2: Flexbox layout analysis
    const parent = element.parentElement;
    if (parent) {
      const parentStyle = window.getComputedStyle(parent);

      // Check if parent uses flexbox
      if (parentStyle.display === 'flex') {
        const justifyContent = parentStyle.justifyContent;
        const alignItems = parentStyle.alignItems;

        // Right-aligned flex items are typically user messages
        if (justifyContent === 'flex-end' || justifyContent === 'end') {
          return 'user';
        }

        // Left-aligned flex items are typically assistant messages
        if (justifyContent === 'flex-start' || justifyContent === 'start') {
          return 'assistant';
        }

        // Items aligned to end are typically user messages
        if (alignItems === 'flex-end' || alignItems === 'end') {
          return 'user';
        }

        // Items aligned to start are typically assistant messages
        if (alignItems === 'flex-start' || alignItems === 'start') {
          return 'assistant';
        }
      }
    }

    // Strategy 3: CSS Grid layout analysis
    if (parent) {
      const parentStyle = window.getComputedStyle(parent);

      if (parentStyle.display === 'grid') {
        const elementStyle = window.getComputedStyle(element);
        const justifySelf = elementStyle.justifySelf;

        // Grid items justified to end are typically user messages
        if (justifySelf === 'end' || justifySelf === 'flex-end') {
          return 'user';
        }

        // Grid items justified to start are typically assistant messages
        if (justifySelf === 'start' || justifySelf === 'flex-start') {
          return 'assistant';
        }
      }
    }

    // Strategy 4: Text alignment analysis
    const elementStyle = window.getComputedStyle(element);
    const textAlign = elementStyle.textAlign;

    // Right-aligned text often indicates user messages
    if (textAlign === 'right' || textAlign === 'end') {
      return 'user';
    }

    // Left-aligned text often indicates assistant messages
    if (textAlign === 'left' || textAlign === 'start') {
      return 'assistant';
    }

    // Strategy 5: Margin analysis
    const marginLeft = parseInt(elementStyle.marginLeft, 10) || 0;
    const marginRight = parseInt(elementStyle.marginRight, 10) || 0;

    // Large left margin with auto right margin suggests user message
    if (marginLeft > 50 && elementStyle.marginRight === 'auto') {
      return 'user';
    }

    // Large right margin with auto left margin suggests assistant message
    if (marginRight > 50 && elementStyle.marginLeft === 'auto') {
      return 'assistant';
    }

    // Strategy 6: Float analysis
    const float = elementStyle.float;
    if (float === 'right') {
      return 'user';
    }
    if (float === 'left') {
      return 'assistant';
    }

    return null;
  } catch (error) {
    // If any positioning analysis fails, return null
    console.warn('Position-based role detection failed:', error);
    return null;
  }
}

/**
 * Enhanced message role extraction with comprehensive fallback strategies
 * Integrates all detection methods for maximum reliability
 * Requirements: 1.1, 1.2
 */
export function extractMessageRoleWithFallback(element: HTMLElement): {
  role: 'user' | 'assistant' | null;
  method: string;
  confidence: number;
} {
  // Try primary data attribute method (highest confidence)
  const dataRole = element.getAttribute('data-message-author-role');
  if (dataRole === 'user' || dataRole === 'assistant') {
    return {
      role: dataRole,
      method: 'data-attribute',
      confidence: 1.0
    };
  }

  // Try testid-based detection (high confidence)
  const testId = element.getAttribute('data-testid');
  if (testId) {
    if (testId.includes('user')) {
      return {
        role: 'user',
        method: 'testid',
        confidence: 0.9
      };
    }
    if (testId.includes('bot') || testId.includes('assistant')) {
      return {
        role: 'assistant',
        method: 'testid',
        confidence: 0.9
      };
    }
  }

  // Try class-based detection (medium confidence)
  const className = element.className.toLowerCase();
  if (className.includes('user')) {
    return {
      role: 'user',
      method: 'class-name',
      confidence: 0.7
    };
  }
  if (className.includes('assistant') || className.includes('bot')) {
    return {
      role: 'assistant',
      method: 'class-name',
      confidence: 0.7
    };
  }

  // Try heuristic detection (lower confidence)
  const heuristicRole = detectRoleHeuristically(element);
  if (heuristicRole) {
    return {
      role: heuristicRole,
      method: 'heuristic',
      confidence: 0.5
    };
  }

  return {
    role: null,
    method: 'none',
    confidence: 0.0
  };
}

/**
 * Extract message ID from a message element
 * Uses the data-message-id attribute
 */
export function extractMessageId(element: HTMLElement): string | null {
  return element.getAttribute('data-message-id');
}

/**
 * Parse the entire conversation from the current ChatGPT page
 * Enhanced with selector strategy system for DOM structure change resilience
 * Returns an array of conversation messages in chronological order
 * Optimized for large conversations with memory management
 * Requirements: 1.1, 1.2, 1.3, 1.7
 */
export function parseConversation(): ConversationMessage[] {
  ConversationPerformanceMonitor.start('parse_conversation');

  try {
    // Try all selector strategies to find message elements
    const selectorResult = tryAllSelectorStrategies();

    if (!selectorResult.success || !selectorResult.elements) {
      // Fallback to legacy selector for backward compatibility
      const legacyElements = document.querySelectorAll(SELECTORS.messageElements);
      if (legacyElements.length === 0) {
        throw new Error('No conversation messages found on the page using any strategy');
      }

      console.warn('All selector strategies failed, using legacy selector');
      return parseConversationWithElements(legacyElements, 'legacy_fallback');
    }

    console.log(`Using selector strategy: ${selectorResult.strategy}`);
    return parseConversationWithElements(selectorResult.elements, selectorResult.strategy);

  } catch (error) {
    ConversationPerformanceMonitor.end('parse_conversation');
    console.error('Failed to parse conversation:', error);
    throw new Error(`DOM parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Parse conversation with given elements and strategy
 * Maintains existing BATCH_SIZE=50 processing and memory management
 * Requirements: 1.1, 1.2, 1.3, 1.7
 */
function parseConversationWithElements(
  messageElements: NodeListOf<Element>,
  strategy: string
): ConversationMessage[] {
  try {
    // Pre-allocate array with known size for better memory efficiency
    const messages: ConversationMessage[] = new Array(messageElements.length);
    const errors: string[] = [];
    let validMessageCount = 0;

    // Use ConversationMemoryManager for optimal batch sizing
    const optimalBatchSize = ConversationMemoryManager.getOptimalBatchSize(messageElements.length);
    const BATCH_SIZE = Math.min(optimalBatchSize, 50); // Maintain existing BATCH_SIZE=50 limit
    const totalElements = messageElements.length;

    console.log(`Processing ${totalElements} elements with batch size ${BATCH_SIZE} using strategy: ${strategy}`);

    for (let batchStart = 0; batchStart < totalElements; batchStart += BATCH_SIZE) {
      const batchEnd = Math.min(batchStart + BATCH_SIZE, totalElements);

      // Memory management: check usage before processing large batches
      if (batchStart > 0 && batchStart % (BATCH_SIZE * 4) === 0) {
        const memoryUsage = ConversationMemoryManager.getApproximateMemoryUsage();
        if (memoryUsage > 40) { // Threshold slightly below 50MB limit
          console.log(`Memory usage: ${memoryUsage.toFixed(2)}MB, triggering cleanup`);
          ConversationMemoryManager.cleanup();
        }
      }

      // Process current batch
      for (let i = batchStart; i < batchEnd; i++) {
        const element = messageElements[i];

        try {
          if (!(element instanceof HTMLElement)) {
            errors.push(`Element ${i} is not an HTMLElement`);
            continue;
          }

          // Use enhanced role extraction with fallback strategies
          const role = extractMessageRole(element);
          if (!role) {
            errors.push(`Element ${i} has no valid role (strategy: ${strategy})`);
            continue;
          }

          let content: string;

          // Extract content based on message role using enhanced fallback methods
          try {
            if (role === 'user') {
              content = extractUserMessageWithFallback(element);
            } else {
              content = extractAssistantMessageWithFallback(element);
            }
          } catch (error) {
            // Fallback to legacy methods if enhanced methods fail
            try {
              if (role === 'user') {
                content = extractUserMessage(element);
              } else {
                content = extractAssistantMessage(element);
              }
              console.warn(`Enhanced extraction failed, used legacy method for ${role} message ${i}`);
            } catch (legacyError) {
              errors.push(`Failed to extract content from ${role} message ${i}: ${error instanceof Error ? error.message : 'Unknown error'}`);
              continue;
            }
          }

          // Skip empty messages but log them
          if (!content.trim()) {
            console.warn(`Empty ${role} message at index ${i} (strategy: ${strategy})`);
            continue;
          }

          // Create message object and store at correct index
          messages[validMessageCount] = {
            role,
            content: content.trim()
            // Note: timestamp is optional and not available from DOM structure
          };

          validMessageCount++;
        } catch (error) {
          errors.push(`Error processing message ${i}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      // Note: Yielding control would require async function, 
      // but DOM parsing should be synchronous for Chrome extension compatibility
      // For very large conversations, we rely on batch processing instead
    }

    // Trim array to actual size and clean up unused slots
    const finalMessages = messages.slice(0, validMessageCount);

    // Log parsing results with strategy information
    if (errors.length > 0) {
      console.warn(`DOM parsing encountered ${errors.length} errors using strategy '${strategy}':`, errors.slice(0, 5)); // Log first 5 errors
    }

    if (finalMessages.length === 0) {
      throw new Error(`No valid conversation messages could be extracted using strategy '${strategy}'`);
    }

    const duration = ConversationPerformanceMonitor.end('parse_conversation');
    console.log(`Successfully parsed ${finalMessages.length} messages using strategy '${strategy}' (${errors.length} errors, ${duration.toFixed(2)}ms)`);

    // Log parsing session summary with DOMParsingLogger
    // Requirements: 1.5, 1.6
    DOMParsingLogger.logParsingSession(
      messageElements.length,
      finalMessages.length,
      strategy,
      duration,
      errors
    );

    return finalMessages;

  } catch (error) {
    console.error('Failed to parse conversation with elements:', error);
    throw new Error(`DOM parsing with elements failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Enhanced conversation parsing with fallback element collection
 * Attempts multiple strategies for element collection when primary fails
 * Requirements: 1.1, 1.2, 1.3, 1.7
 */
export function parseConversationWithFallback(): ConversationMessage[] {
  ConversationPerformanceMonitor.start('parse_conversation_fallback');

  try {
    // Try primary parsing
    try {
      const result = parseConversation();
      ConversationPerformanceMonitor.end('parse_conversation_fallback');
      return result;
    } catch (primaryError) {
      console.warn('Primary parsing failed, attempting fallback collection:', primaryError);
    }

    // Fallback: Try to collect elements using different approaches
    const fallbackElements = collectElementsWithFallback();

    if (fallbackElements.length === 0) {
      throw new Error('No conversation elements could be collected using any method');
    }

    console.log(`Fallback collection found ${fallbackElements.length} potential message elements`);

    // Convert to NodeListOf<Element> for compatibility
    const elementArray = Array.from(fallbackElements);
    const nodeList = {
      length: elementArray.length,
      item: (index: number) => elementArray[index] || null,
      forEach: (callback: (value: Element, key: number, parent: NodeListOf<Element>) => void) => {
        elementArray.forEach((element, index) => callback(element, index, nodeList as NodeListOf<Element>));
      },
      [Symbol.iterator]: () => elementArray[Symbol.iterator]()
    } as unknown as NodeListOf<Element>;

    const result = parseConversationWithElements(nodeList, 'fallback_collection');
    ConversationPerformanceMonitor.end('parse_conversation_fallback');
    return result;

  } catch (error) {
    ConversationPerformanceMonitor.end('parse_conversation_fallback');
    console.error('All parsing methods failed:', error);
    throw new Error(`Complete parsing failure: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Collect message elements using fallback strategies
 * Requirements: 1.1, 1.2, 1.3
 */
function collectElementsWithFallback(): Element[] {
  const collectedElements: Element[] = [];

  // Strategy 1: Try each selector strategy individually
  for (const strategy of SELECTOR_STRATEGIES) {
    try {
      const elements = trySelectorsAll(strategy.selectors.messageElements);
      if (elements && elements.length > 0) {
        collectedElements.push(...Array.from(elements));
        console.log(`Fallback collection: strategy '${strategy.name}' found ${elements.length} elements`);
      }
    } catch (error) {
      console.warn(`Fallback collection failed for strategy '${strategy.name}':`, error);
    }
  }

  // Strategy 2: Generic element collection based on common patterns
  if (collectedElements.length === 0) {
    const genericSelectors = [
      'div[class*="group"]',
      'div[class*="flex"]',
      'div[class*="message"]',
      'div[data-testid]',
      'div[data-message]'
    ];

    for (const selector of genericSelectors) {
      try {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          // Filter elements that might contain conversation content
          const filteredElements = Array.from(elements).filter(element => {
            const text = element.textContent?.trim() || '';
            return text.length > 10; // Minimum content length
          });

          if (filteredElements.length > 0) {
            collectedElements.push(...filteredElements);
            console.log(`Generic collection: selector '${selector}' found ${filteredElements.length} potential elements`);
            break; // Use first successful generic strategy
          }
        }
      } catch (error) {
        console.warn(`Generic collection failed for selector '${selector}':`, error);
      }
    }
  }

  // Remove duplicates based on element reference
  const uniqueElements = Array.from(new Set(collectedElements));

  console.log(`Fallback collection completed: ${uniqueElements.length} unique elements collected`);
  return uniqueElements;
}

/**
 * Validate that we're on a ChatGPT conversation page
 * Checks for the presence of expected DOM elements
 */
export function validateChatGPTPage(): boolean {
  // Check if we're on chatgpt.com domain
  if (window.location.hostname.indexOf('chatgpt.com') === -1) {
    return false;
  }

  // Check for presence of conversation elements
  const messageElements = document.querySelectorAll(SELECTORS.messageElements);
  return messageElements.length > 0;
}

/**
 * Enhanced conversation statistics with selector strategy detection
 * Extended to report detection methods and strategy success/failure
 * Requirements: 1.5, 1.6
 */
export function getConversationStats(): {
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  hasContent: boolean;
  detectionMethod: string;
  strategyResults: SelectorStrategyLog[];
  performanceMetrics: Record<string, number>;
} {
  ConversationPerformanceMonitor.start('conversation_stats');

  // Try all selector strategies and log results
  const strategyResults: SelectorStrategyLog[] = [];
  let successfulStrategy: string = 'none';
  let totalMessages = 0;
  let userMessages = 0;
  let assistantMessages = 0;

  // Test each strategy and collect detailed results
  for (const strategy of SELECTOR_STRATEGIES) {
    const strategyLog = testSelectorStrategy(strategy);
    strategyResults.push(strategyLog);

    if (strategyLog.success && successfulStrategy === 'none') {
      successfulStrategy = strategy.name;
      totalMessages = strategyLog.elementsFound;

      // Count user and assistant messages using the successful strategy
      try {
        const userElements = trySelectorsAll(strategy.selectors.userMessages);
        const assistantElements = trySelectorsAll(strategy.selectors.assistantMessages);
        userMessages = userElements ? userElements.length : 0;
        assistantMessages = assistantElements ? assistantElements.length : 0;
      } catch (error) {
        console.warn(`Failed to count messages for strategy ${strategy.name}:`, error);
      }
    }
  }

  // Fallback to legacy selectors if all strategies failed
  if (successfulStrategy === 'none') {
    const legacyUserElements = document.querySelectorAll(SELECTORS.userMessages);
    const legacyAssistantElements = document.querySelectorAll(SELECTORS.assistantMessages);

    userMessages = legacyUserElements.length;
    assistantMessages = legacyAssistantElements.length;
    totalMessages = userMessages + assistantMessages;
    successfulStrategy = 'legacy_fallback';

    // Log legacy fallback usage
    strategyResults.push({
      strategyName: 'legacy_fallback',
      success: totalMessages > 0,
      elementsFound: totalMessages,
      performanceMs: 0,
      errors: totalMessages === 0 ? ['No elements found with legacy selectors'] : [],
      selectors: {
        messageElements: [SELECTORS.messageElements],
        userMessages: [SELECTORS.userMessages],
        assistantMessages: [SELECTORS.assistantMessages]
      }
    });
  }

  const duration = ConversationPerformanceMonitor.end('conversation_stats');

  // Enhanced debug logging for detailed information
  // Requirements: 1.5, 1.6
  console.log('🔍 Enhanced Selector Strategy Analysis:', {
    successfulStrategy,
    totalStrategiesTested: strategyResults.length,
    detectionSummary: {
      totalMessages,
      userMessages,
      assistantMessages,
      hasContent: totalMessages > 0
    },
    strategyPerformance: strategyResults.map(r => ({
      strategy: r.strategyName,
      success: r.success,
      elements: r.elementsFound,
      performance: `${r.performanceMs.toFixed(2)}ms`,
      errors: r.errors.length,
      selectors: {
        messageElements: r.selectors.messageElements.length,
        userMessages: r.selectors.userMessages.length,
        assistantMessages: r.selectors.assistantMessages.length
      }
    })),
    performanceMetrics: {
      totalAnalysisTime: `${duration.toFixed(2)}ms`,
      averageStrategyTime: strategyResults.length > 0
        ? `${(strategyResults.reduce((sum, r) => sum + r.performanceMs, 0) / strategyResults.length).toFixed(2)}ms`
        : '0ms'
    }
  });

  // Log detailed error information if any strategies failed
  const failedStrategies = strategyResults.filter(r => !r.success);
  if (failedStrategies.length > 0) {
    console.warn('⚠️ Failed Strategy Details:', failedStrategies.map(r => ({
      strategy: r.strategyName,
      errors: r.errors,
      testedSelectors: r.selectors.messageElements
    })));
  }

  // Log successful strategy details for debugging
  if (successfulStrategy !== 'none') {
    const successfulStrategyResult = strategyResults.find(r => r.strategyName === successfulStrategy);
    if (successfulStrategyResult) {
      console.log('✅ Successful Strategy Details:', {
        strategy: successfulStrategy,
        elementsFound: successfulStrategyResult.elementsFound,
        performance: `${successfulStrategyResult.performanceMs.toFixed(2)}ms`,
        selectors: successfulStrategyResult.selectors
      });
    }
  }

  return {
    totalMessages,
    userMessages,
    assistantMessages,
    hasContent: totalMessages > 0,
    detectionMethod: successfulStrategy,
    strategyResults,
    performanceMetrics: ConversationPerformanceMonitor.getMetrics()
  };
}

/**
 * Get detailed debug information for troubleshooting
 * Provides comprehensive information about DOM parsing state and strategy results
 * Requirements: 1.5, 1.6
 */
export function getDebugInfo(): {
  currentPage: {
    url: string;
    title: string;
    domain: string;
  };
  domState: {
    isValidPage: boolean;
    hasConversationContent: boolean;
    totalElements: number;
  };
  strategyAnalysis: {
    availableStrategies: string[];
    lastSuccessfulStrategy: string;
    strategyResults: SelectorStrategyLog[];
  };
  performanceMetrics: Record<string, number>;
  recentLogs: DOMParsingLog[];
} {
  // Get current page information
  const currentPage = {
    url: window.location.href,
    title: document.title,
    domain: window.location.hostname
  };

  // Analyze DOM state
  const isValidPage = validateChatGPTPage();
  const stats = getConversationStats();
  const domState = {
    isValidPage,
    hasConversationContent: stats.hasContent,
    totalElements: document.querySelectorAll('*').length
  };

  // Get strategy analysis
  const strategyAnalysis = {
    availableStrategies: SELECTOR_STRATEGIES.map(s => s.name),
    lastSuccessfulStrategy: stats.detectionMethod,
    strategyResults: stats.strategyResults
  };

  // Get performance metrics
  const performanceMetrics = ConversationPerformanceMonitor.getMetrics();

  // Get recent logs
  const recentLogs = DOMParsingLogger.getLogs().slice(-10); // Last 10 logs

  const debugInfo = {
    currentPage,
    domState,
    strategyAnalysis,
    performanceMetrics,
    recentLogs
  };

  // Log debug info to console for easy access
  console.log('🐛 DOM Parser Debug Information:', debugInfo);

  return debugInfo;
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
 * Test a single selector strategy and return detailed log
 * Requirements: 1.5, 1.6
 */
export function testSelectorStrategy(strategy: SelectorStrategy): SelectorStrategyLog {
  const startTime = performance.now();
  const errors: string[] = [];
  let elementsFound = 0;
  let success = false;

  try {
    // Test message elements selector
    const elements = trySelectorsAll(strategy.selectors.messageElements);
    if (elements && elements.length > 0) {
      elementsFound = elements.length;
      success = true;
    } else {
      errors.push('No message elements found');
    }

    // Test individual selectors for detailed logging
    for (const selector of strategy.selectors.messageElements) {
      try {
        const testElements = document.querySelectorAll(selector);
        if (testElements.length === 0) {
          errors.push(`Selector '${selector}' found no elements`);
        }
      } catch (error) {
        errors.push(`Selector '${selector}' failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

  } catch (error) {
    errors.push(`Strategy test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  const endTime = performance.now();
  const performanceMs = endTime - startTime;

  return {
    strategyName: strategy.name,
    success,
    elementsFound,
    performanceMs,
    errors,
    selectors: {
      messageElements: strategy.selectors.messageElements,
      userMessages: strategy.selectors.userMessages,
      assistantMessages: strategy.selectors.assistantMessages
    }
  };
}

/**
 * Enhanced logging system for DOM parsing operations
 * Integrates with ConversationPerformanceMonitor for comprehensive metrics
 * Requirements: 1.5, 1.6
 */
export class DOMParsingLogger {
  private static logs: DOMParsingLog[] = [];
  private static readonly MAX_LOGS = 100; // Limit log storage for memory management

  /**
   * Log selector strategy success/failure
   */
  static logSelectorStrategy(
    strategy: string,
    success: boolean,
    elementsFound: number,
    duration: number,
    errors: string[] = []
  ): void {
    const log: DOMParsingLog = {
      timestamp: new Date().toISOString(),
      type: 'selector_strategy',
      strategy,
      success,
      elementsFound,
      duration,
      errors: [...errors],
      performanceMetrics: ConversationPerformanceMonitor.getMetrics()
    };

    this.addLog(log);

    if (success) {
      console.log(`✅ Selector strategy '${strategy}' succeeded: ${elementsFound} elements in ${duration.toFixed(2)}ms`);
    } else {
      console.warn(`❌ Selector strategy '${strategy}' failed in ${duration.toFixed(2)}ms:`, errors);
    }
  }

  /**
   * Log content extraction attempts
   */
  static logContentExtraction(
    messageType: 'user' | 'assistant',
    success: boolean,
    method: string,
    contentLength: number = 0,
    errors: string[] = []
  ): void {
    const log: DOMParsingLog = {
      timestamp: new Date().toISOString(),
      type: 'content_extraction',
      messageType,
      success,
      method,
      contentLength,
      errors: [...errors],
      performanceMetrics: ConversationPerformanceMonitor.getMetrics()
    };

    this.addLog(log);

    if (success) {
      console.log(`✅ ${messageType} content extracted via '${method}': ${contentLength} chars`);
    } else {
      console.warn(`❌ ${messageType} content extraction failed via '${method}':`, errors);
    }
  }

  /**
   * Log parsing session summary
   */
  static logParsingSession(
    totalMessages: number,
    successfulMessages: number,
    strategy: string,
    duration: number,
    errors: string[]
  ): void {
    const log: DOMParsingLog = {
      timestamp: new Date().toISOString(),
      type: 'parsing_session',
      totalMessages,
      successfulMessages,
      strategy,
      duration,
      errors: [...errors],
      performanceMetrics: ConversationPerformanceMonitor.getMetrics(),
      success: successfulMessages > 0
    };

    this.addLog(log);

    const successRate = totalMessages > 0 ? (successfulMessages / totalMessages * 100).toFixed(1) : '0';
    console.log(`📊 Parsing session completed: ${successfulMessages}/${totalMessages} messages (${successRate}%) using '${strategy}' in ${duration.toFixed(2)}ms`);

    if (errors.length > 0) {
      console.warn(`⚠️ Session errors (${errors.length}):`, errors.slice(0, 3)); // Show first 3 errors
    }
  }

  /**
   * Get all logs for debugging
   */
  static getLogs(): DOMParsingLog[] {
    return [...this.logs];
  }

  /**
   * Get logs filtered by type
   */
  static getLogsByType(type: DOMParsingLog['type']): DOMParsingLog[] {
    return this.logs.filter(log => log.type === type);
  }

  /**
   * Clear all logs
   */
  static clearLogs(): void {
    this.logs = [];
    console.log('🧹 DOM parsing logs cleared');
  }

  /**
   * Get parsing statistics from logs
   */
  static getParsingStatistics(): {
    totalSessions: number;
    successfulStrategies: string[];
    averagePerformance: number;
    commonErrors: string[];
  } {
    const sessionLogs = this.getLogsByType('parsing_session');
    const strategyLogs = this.getLogsByType('selector_strategy');

    const successfulStrategies = strategyLogs
      .filter(log => log.success)
      .map(log => log.strategy || 'unknown');

    const averagePerformance = sessionLogs.length > 0
      ? sessionLogs.reduce((sum, log) => sum + (log.duration || 0), 0) / sessionLogs.length
      : 0;

    const allErrors = this.logs.flatMap(log => log.errors || []);
    const errorCounts = allErrors.reduce((counts, error) => {
      counts[error] = (counts[error] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);

    const commonErrors = Object.entries(errorCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([error]) => error);

    return {
      totalSessions: sessionLogs.length,
      successfulStrategies: [...new Set(successfulStrategies)],
      averagePerformance,
      commonErrors
    };
  }

  /**
   * Add log with memory management
   */
  private static addLog(log: DOMParsingLog): void {
    this.logs.push(log);

    // Maintain log limit for memory management
    if (this.logs.length > this.MAX_LOGS) {
      this.logs = this.logs.slice(-this.MAX_LOGS);
    }
  }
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

/**
 * Check if conversation content is currently loaded
 * Synchronous version for immediate checking
 */
export function isConversationLoaded(): boolean {
  return validateChatGPTPage();
}

/**
 * Memory management utilities for large conversation processing
 */
export class ConversationMemoryManager {
  private static readonly MAX_BATCH_SIZE = 100;
  private static readonly MEMORY_THRESHOLD_MB = 50;

  /**
   * Check current memory usage (approximate)
   */
  static getApproximateMemoryUsage(): number {
    if ('memory' in performance) {
      // @ts-ignore - performance.memory is available in Chrome
      return (performance.memory.usedJSHeapSize / 1024 / 1024);
    }
    return 0;
  }

  /**
   * Determine optimal batch size based on conversation size and memory
   */
  static getOptimalBatchSize(totalMessages: number): number {
    const memoryUsage = this.getApproximateMemoryUsage();

    if (memoryUsage > this.MEMORY_THRESHOLD_MB) {
      return Math.min(25, this.MAX_BATCH_SIZE);
    }

    if (totalMessages > 500) {
      return Math.min(50, this.MAX_BATCH_SIZE);
    }

    return this.MAX_BATCH_SIZE;
  }

  /**
   * Force garbage collection if available (Chrome DevTools)
   */
  static forceGarbageCollection(): void {
    if ('gc' in window) {
      // @ts-ignore - gc is available in Chrome DevTools
      window.gc();
    }
  }

  /**
   * Clean up large objects and force memory cleanup
   */
  static cleanup(): void {
    this.forceGarbageCollection();
  }
}

/**
 * Performance monitoring utilities
 */
export class ConversationPerformanceMonitor {
  private static startTime: number = 0;
  private static metrics: Map<string, number> = new Map();

  /**
   * Start performance monitoring
   */
  static start(operation: string): void {
    this.startTime = performance.now();
    this.metrics.set(`${operation}_start`, this.startTime);
  }

  /**
   * End performance monitoring and log results
   */
  static end(operation: string): number {
    const endTime = performance.now();
    const duration = endTime - this.startTime;
    this.metrics.set(`${operation}_duration`, duration);

    console.log(`Performance: ${operation} completed in ${duration.toFixed(2)}ms`);
    return duration;
  }

  /**
   * Get all performance metrics
   */
  static getMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics);
  }

  /**
   * Clear all metrics
   */
  static clear(): void {
    this.metrics.clear();
  }
}