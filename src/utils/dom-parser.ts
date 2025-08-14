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
    
    const textParts: string[] = [];
    
    paragraphs.forEach((paragraph, index) => {
      try {
        let text = paragraph.innerHTML;
        
        // Convert <br> tags to line breaks
        text = text.replace(/<br\s*\/?>/gi, '\n');
        
        // Remove HTML tags while preserving content
        text = text.replace(/<[^>]*>/g, '');
        
        // Clean up whitespace and decode HTML entities
        text = text.trim();
        text = text.replace(/&nbsp;/g, ' ');
        text = text.replace(/&amp;/g, '&');
        text = text.replace(/&lt;/g, '<');
        text = text.replace(/&gt;/g, '>');
        text = text.replace(/&quot;/g, '"');
        text = text.replace(/&#39;/g, "'");
        
        if (text) {
          textParts.push(text);
        }
      } catch (error) {
        console.warn(`Failed to process assistant message paragraph ${index}:`, error);
      }
    });
    
    if (textParts.length === 0) {
      throw new Error('No valid assistant message content found');
    }
    
    // Join paragraphs with double line breaks to preserve structure
    return textParts.join('\n\n');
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
 */
export function parseConversation(): ConversationMessage[] {
  try {
    // Find all message elements on the page
    const messageElements = document.querySelectorAll(SELECTORS.messageElements);
    
    if (messageElements.length === 0) {
      throw new Error('No conversation messages found on the page');
    }
    
    const messages: ConversationMessage[] = [];
    const errors: string[] = [];
    
    messageElements.forEach((element, index) => {
      try {
        if (!(element instanceof HTMLElement)) {
          errors.push(`Element ${index} is not an HTMLElement`);
          return;
        }
        
        const role = extractMessageRole(element);
        if (!role) {
          errors.push(`Element ${index} has no valid role`);
          return;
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
          errors.push(`Failed to extract content from ${role} message ${index}: ${error instanceof Error ? error.message : 'Unknown error'}`);
          return;
        }
        
        // Skip empty messages but log them
        if (!content.trim()) {
          console.warn(`Empty ${role} message at index ${index}`);
          return;
        }
        
        // Create message object
        const message: ConversationMessage = {
          role,
          content: content.trim()
          // Note: timestamp is optional and not available from DOM structure
        };
        
        messages.push(message);
      } catch (error) {
        errors.push(`Error processing message ${index}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    });
    
    // Log any errors encountered during parsing
    if (errors.length > 0) {
      console.warn('DOM parsing encountered errors:', errors);
    }
    
    if (messages.length === 0) {
      throw new Error('No valid conversation messages could be extracted from the page');
    }
    
    console.log(`Successfully parsed ${messages.length} messages (${errors.length} errors encountered)`);
    return messages;
    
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