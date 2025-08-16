/**
 * DOM parsing utilities for extracting ChatGPT conversation data
 * Based on the actual ChatGPT HTML structure analysis
 * Enhanced with selector strategy system for DOM structure change resilience
 */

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

// Import and re-export conversation functions
export {
  getConversationStats,
  validateChatGPTPage,
  isConversationLoaded,
  getDebugInfo,
  testSelectorStrategy
} from './conversation';






