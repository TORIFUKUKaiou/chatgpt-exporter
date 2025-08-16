/**
 * Selector strategies and related functions for DOM parsing
 * Extracted from dom/index.ts - exact copy
 */

import { SelectorStrategy, SelectorResult } from './types';
import { ConversationPerformanceMonitor, DOMParsingLogger } from './monitoring';

/**
 * Multiple selector strategies for DOM structure change resilience
 * Extends existing SELECTORS constant with fallback strategies
 * Requirements: 1.1, 1.2, 1.3
 */
export const SELECTOR_STRATEGIES: SelectorStrategy[] = [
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
export const SELECTORS = {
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
