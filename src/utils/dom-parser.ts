/**
 * DOM parsing utilities for extracting ChatGPT conversation data
 * Based on the actual ChatGPT HTML structure analysis
 */

import { ConversationMessage } from '../types/types';

/**
 * DOM selectors for ChatGPT conversation elements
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
 * Extract user message content from a user message element
 * Targets: .whitespace-pre-wrap elements within user message containers
 */
export function extractUserMessage(element: HTMLElement): string {
  try {
    const contentElement = element.querySelector(SELECTORS.userContent);
    if (!contentElement) {
      throw new Error('User message content element not found');
    }
    
    // Get text content and clean it up
    let content = contentElement.textContent?.trim() || '';
    
    if (!content) {
      throw new Error('User message content is empty');
    }
    
    // Remove surrounding quotes if present (common in user messages)
    if (content.charAt(0) === '"' && content.charAt(content.length - 1) === '"') {
      content = content.slice(1, -1);
    }
    
    return content;
  } catch (error) {
    console.error('Failed to extract user message:', error);
    throw new Error(`User message extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Extract assistant message content from an assistant message element
 * Targets: p[data-start] elements within .markdown.prose containers
 * Optimized for memory efficiency with large messages
 */
export function extractAssistantMessage(element: HTMLElement): string {
  try {
    const markdownContainer = element.querySelector(SELECTORS.markdownContainer);
    if (!markdownContainer) {
      throw new Error('Assistant message markdown container not found');
    }
    
    // Find all paragraph elements with data-start attribute
    const paragraphs = markdownContainer.querySelectorAll('p[data-start]');
    
    if (paragraphs.length === 0) {
      throw new Error('No assistant message paragraphs found');
    }
    
    // Use array join for better memory efficiency with large content
    const textParts: string[] = new Array(paragraphs.length);
    let validParts = 0;
    
    // Pre-compile regex patterns for better performance
    const brTagRegex = /<br\s*\/?>/gi;
    const htmlTagRegex = /<[^>]*>/g;
    const entityMap = new Map([
      ['&nbsp;', ' '],
      ['&amp;', '&'],
      ['&lt;', '<'],
      ['&gt;', '>'],
      ['&quot;', '"'],
      ['&#39;', "'"]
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
        
        // Use Map for faster entity replacement
        for (const [entity, replacement] of entityMap) {
          text = text.replace(new RegExp(entity, 'g'), replacement);
        }
        
        if (text) {
          textParts[validParts] = text;
          validParts++;
        }
      } catch (error) {
        console.warn(`Failed to process assistant message paragraph ${index}:`, error);
      }
    });
    
    if (validParts === 0) {
      throw new Error('No valid assistant message content found');
    }
    
    // Join only valid parts with double line breaks to preserve structure
    return textParts.slice(0, validParts).join('\n\n');
  } catch (error) {
    console.error('Failed to extract assistant message:', error);
    throw new Error(`Assistant message extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Extract message role from a message element
 * Uses the data-message-author-role attribute
 */
export function extractMessageRole(element: HTMLElement): 'user' | 'assistant' | null {
  const role = element.getAttribute('data-message-author-role');
  if (role === 'user' || role === 'assistant') {
    return role;
  }
  return null;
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
 * Returns an array of conversation messages in chronological order
 * Optimized for large conversations with memory management
 */
export function parseConversation(): ConversationMessage[] {
  try {
    // Find all message elements on the page
    const messageElements = document.querySelectorAll(SELECTORS.messageElements);
    
    if (messageElements.length === 0) {
      throw new Error('No conversation messages found on the page');
    }
    
    // Pre-allocate array with known size for better memory efficiency
    const messages: ConversationMessage[] = new Array(messageElements.length);
    const errors: string[] = [];
    let validMessageCount = 0;
    
    // Process messages in batches to avoid blocking the main thread
    const BATCH_SIZE = 50;
    const totalElements = messageElements.length;
    
    for (let batchStart = 0; batchStart < totalElements; batchStart += BATCH_SIZE) {
      const batchEnd = Math.min(batchStart + BATCH_SIZE, totalElements);
      
      // Process current batch
      for (let i = batchStart; i < batchEnd; i++) {
        const element = messageElements[i];
        
        try {
          if (!(element instanceof HTMLElement)) {
            errors.push(`Element ${i} is not an HTMLElement`);
            continue;
          }
          
          const role = extractMessageRole(element);
          if (!role) {
            errors.push(`Element ${i} has no valid role`);
            continue;
          }
          
          let content: string;
          
          // Extract content based on message role
          try {
            if (role === 'user') {
              content = extractUserMessage(element);
            } else {
              content = extractAssistantMessage(element);
            }
          } catch (error) {
            errors.push(`Failed to extract content from ${role} message ${i}: ${error instanceof Error ? error.message : 'Unknown error'}`);
            continue;
          }
          
          // Skip empty messages but log them
          if (!content.trim()) {
            console.warn(`Empty ${role} message at index ${i}`);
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
    
    // Log any errors encountered during parsing
    if (errors.length > 0) {
      console.warn('DOM parsing encountered errors:', errors);
    }
    
    if (finalMessages.length === 0) {
      throw new Error('No valid conversation messages could be extracted from the page');
    }
    
    console.log(`Successfully parsed ${finalMessages.length} messages (${errors.length} errors encountered)`);
    return finalMessages;
    
  } catch (error) {
    console.error('Failed to parse conversation:', error);
    throw new Error(`DOM parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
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
 * Get conversation statistics
 * Returns basic info about the current conversation
 */
export function getConversationStats(): {
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  hasContent: boolean;
} {
  const userElements = document.querySelectorAll(SELECTORS.userMessages);
  const assistantElements = document.querySelectorAll(SELECTORS.assistantMessages);
  
  return {
    totalMessages: userElements.length + assistantElements.length,
    userMessages: userElements.length,
    assistantMessages: assistantElements.length,
    hasContent: userElements.length > 0 || assistantElements.length > 0
  };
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