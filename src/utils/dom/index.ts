/**
 * DOM parsing utilities for extracting ChatGPT conversation data
 * Based on the actual ChatGPT HTML structure analysis
 * Enhanced with selector strategy system for DOM structure change resilience
 */

import { ConversationMessage } from '../../types/types';
import { findMaxConsecutiveBackticks } from '../export';
import {
  SelectorStrategy,
  SelectorResult,
  ExtractionMethod,
  ExtractionOptions,
  ExtractionResult,
  MarkdownConversionRule,
  SelectorStrategyLog,
  DOMParsingLog
} from './types';
import {
  SELECTOR_STRATEGIES,
  SELECTORS,
  trySelectors,
  trySelectorsAll,
  trySelector,
  tryAllSelectorStrategies
} from './selectors';
import { ConversationPerformanceMonitor, DOMParsingLogger } from './monitoring';

// Re-export monitoring classes for external use
export { ConversationPerformanceMonitor, DOMParsingLogger } from './monitoring';

// Re-export memory management class
export { ConversationMemoryManager } from './memory';

// Import and re-export extraction functions
export {
  extractUserMessageWithFallback,
  extractAssistantMessageWithFallback,
  extractUserMessage,
  extractAssistantMessage,
  extractUserMessageWithDetailedFallback,
  extractMessageRole,
  extractRoleFromParent,
  extractRoleFromSiblings,
  extractMessageRoleWithFallback,
  extractMessageId,
  extractTextContent,
  parseConversationWithFallback,
  parseConversation,
  parseConversationWithElements,
  htmlToMarkdown,
  enhancedQuoteProcessing,
  enhancedTextCleanup,
  normalizeQuoteTypes,
  processQuotes,
  cleanupText,
  processWhitespaceAndLineBreaks,
  normalizeLineBreaks,
  convertHtmlLineBreaks,
  preserveIntentionalLineBreaks,
  processSpaces,
  enhancedWhitespaceProcessing,
  decodeHtmlEntities,
  removeUnnecessarySurroundingQuotes,
  detectRoleHeuristically,
  detectRoleByPosition
} from './extraction';



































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
 * Check if conversation content is currently loaded
 * Synchronous version for immediate checking
 */
export function isConversationLoaded(): boolean {
  return validateChatGPTPage();
}

