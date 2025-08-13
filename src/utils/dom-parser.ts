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
  const contentElement = element.querySelector(SELECTORS.userContent);
  if (!contentElement) {
    return '';
  }
  
  // Get text content and clean it up
  let content = contentElement.textContent?.trim() || '';
  
  // Remove surrounding quotes if present (common in user messages)
  if (content.charAt(0) === '"' && content.charAt(content.length - 1) === '"') {
    content = content.slice(1, -1);
  }
  
  return content;
}

/**
 * Extract assistant message content from an assistant message element
 * Targets: p[data-start] elements within .markdown.prose containers
 */
export function extractAssistantMessage(element: HTMLElement): string {
  const markdownContainer = element.querySelector(SELECTORS.markdownContainer);
  if (!markdownContainer) {
    return '';
  }
  
  // Find all paragraph elements with data-start attribute
  const paragraphs = markdownContainer.querySelectorAll('p[data-start]');
  const textParts: string[] = [];
  
  paragraphs.forEach(paragraph => {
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
    
    if (text) {
      textParts.push(text);
    }
  });
  
  // Join paragraphs with double line breaks to preserve structure
  return textParts.join('\n\n');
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
  // Find all message elements on the page
  const messageElements = document.querySelectorAll(SELECTORS.messageElements);
  const messages: ConversationMessage[] = [];
  
  messageElements.forEach(element => {
    if (!(element instanceof HTMLElement)) {
      return;
    }
    
    const role = extractMessageRole(element);
    if (!role) {
      return;
    }
    
    let content: string;
    
    // Extract content based on message role
    if (role === 'user') {
      content = extractUserMessage(element);
    } else {
      content = extractAssistantMessage(element);
    }
    
    // Skip empty messages
    if (!content.trim()) {
      return;
    }
    
    // Create message object
    const message: ConversationMessage = {
      role,
      content: content.trim()
      // Note: timestamp is optional and not available from DOM structure
    };
    
    messages.push(message);
  });
  
  return messages;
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