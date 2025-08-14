/**
 * Comprehensive test suite for DOM parsing utilities
 * Tests DOM parsing functions with various scenarios and edge cases
 * Requirements: 4.1 - Test DOM parsing functions and error handling scenarios
 */

import { describe, test, expect, beforeEach, vi } from 'vitest';
import {
  extractUserMessage,
  extractAssistantMessage,
  extractMessageRole,
  extractMessageId,
  parseConversation,
  validateChatGPTPage,
  getConversationStats,
  isConversationLoaded
} from '../dom-parser';

// Mock DOM elements for testing
function createMockElement(tagName: string, attributes: Record<string, string> = {}, innerHTML = ''): HTMLElement {
  const element = document.createElement(tagName);
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
  element.innerHTML = innerHTML;
  return element;
}

describe('extractUserMessage', () => {
  test('should extract user message content correctly', () => {
    const mockElement = createMockElement('div', {}, `
      <div class="whitespace-pre-wrap">"Hello, this is a test message"</div>
    `);
    
    const result = extractUserMessage(mockElement);
    
    expect(result).toBe('Hello, this is a test message');
  });

  test('should handle messages without quotes', () => {
    const mockElement = createMockElement('div', {}, `
      <div class="whitespace-pre-wrap">Hello without quotes</div>
    `);
    
    const result = extractUserMessage(mockElement);
    
    expect(result).toBe('Hello without quotes');
  });

  test('should handle multi-line messages', () => {
    const mockElement = createMockElement('div', {}, `
      <div class="whitespace-pre-wrap">Line 1\nLine 2\nLine 3</div>
    `);
    
    const result = extractUserMessage(mockElement);
    
    expect(result).toBe('Line 1\nLine 2\nLine 3');
  });

  test('should throw error when content element not found', () => {
    const mockElement = createMockElement('div', {}, '<div>No whitespace-pre-wrap class</div>');
    
    expect(() => extractUserMessage(mockElement)).toThrow('User message content element not found');
  });

  test('should throw error when content is empty', () => {
    const mockElement = createMockElement('div', {}, `
      <div class="whitespace-pre-wrap">   </div>
    `);
    
    expect(() => extractUserMessage(mockElement)).toThrow('User message content is empty');
  });
});

describe('extractAssistantMessage', () => {
  test('should extract assistant message content correctly', () => {
    const mockElement = createMockElement('div', {}, `
      <div class="markdown prose">
        <p data-start="0" data-end="20">Hello! How can I help you?</p>
        <p data-start="21" data-end="40">I'm here to assist.</p>
      </div>
    `);
    
    const result = extractAssistantMessage(mockElement);
    
    expect(result).toBe('Hello! How can I help you?\n\nI\'m here to assist.');
  });

  test('should handle HTML tags and convert br tags', () => {
    const mockElement = createMockElement('div', {}, `
      <div class="markdown prose">
        <p data-start="0" data-end="30">Hello!<br>This has a line break.</p>
        <p data-start="31" data-end="60">And <strong>bold</strong> text.</p>
      </div>
    `);
    
    const result = extractAssistantMessage(mockElement);
    
    expect(result).toBe('Hello!\nThis has a line break.\n\nAnd bold text.');
  });

  test('should handle HTML entities', () => {
    const mockElement = createMockElement('div', {}, `
      <div class="markdown prose">
        <p data-start="0" data-end="30">&lt;script&gt; &amp; &quot;quotes&quot;</p>
      </div>
    `);
    
    const result = extractAssistantMessage(mockElement);
    
    expect(result).toBe('<script> & "quotes"');
  });

  test('should throw error when markdown container not found', () => {
    const mockElement = createMockElement('div', {}, '<div>No markdown prose class</div>');
    
    expect(() => extractAssistantMessage(mockElement)).toThrow('Assistant message markdown container not found');
  });

  test('should throw error when no paragraphs found', () => {
    const mockElement = createMockElement('div', {}, `
      <div class="markdown prose">
        <div>No paragraphs with data-start</div>
      </div>
    `);
    
    expect(() => extractAssistantMessage(mockElement)).toThrow('No assistant message paragraphs found');
  });

  test('should handle empty paragraphs gracefully', () => {
    const mockElement = createMockElement('div', {}, `
      <div class="markdown prose">
        <p data-start="0" data-end="10">Valid content</p>
        <p data-start="11" data-end="11">   </p>
        <p data-start="12" data-end="20">More content</p>
      </div>
    `);
    
    const result = extractAssistantMessage(mockElement);
    
    expect(result).toBe('Valid content\n\nMore content');
  });
});

describe('extractMessageRole', () => {
  test('should extract user role correctly', () => {
    const mockElement = createMockElement('div', { 'data-message-author-role': 'user' });
    
    const result = extractMessageRole(mockElement);
    
    expect(result).toBe('user');
  });

  test('should extract assistant role correctly', () => {
    const mockElement = createMockElement('div', { 'data-message-author-role': 'assistant' });
    
    const result = extractMessageRole(mockElement);
    
    expect(result).toBe('assistant');
  });

  test('should return null for invalid role', () => {
    const mockElement = createMockElement('div', { 'data-message-author-role': 'invalid' });
    
    const result = extractMessageRole(mockElement);
    
    expect(result).toBeNull();
  });

  test('should return null when attribute missing', () => {
    const mockElement = createMockElement('div');
    
    const result = extractMessageRole(mockElement);
    
    expect(result).toBeNull();
  });
});

describe('extractMessageId', () => {
  test('should extract message ID correctly', () => {
    const mockElement = createMockElement('div', { 'data-message-id': 'test-id-123' });
    
    const result = extractMessageId(mockElement);
    
    expect(result).toBe('test-id-123');
  });

  test('should return null when attribute missing', () => {
    const mockElement = createMockElement('div');
    
    const result = extractMessageId(mockElement);
    
    expect(result).toBeNull();
  });
});

describe('parseConversation', () => {
  beforeEach(() => {
    // Clear the document body before each test
    document.body.innerHTML = '';
  });

  test('should parse a complete conversation correctly', () => {
    document.body.innerHTML = `
      <div data-message-author-role="user" data-message-id="1">
        <div class="whitespace-pre-wrap">Hello, how are you?</div>
      </div>
      <div data-message-author-role="assistant" data-message-id="2">
        <div class="markdown prose">
          <p data-start="0" data-end="20">I'm doing well, thank you!</p>
          <p data-start="21" data-end="40">How can I help you today?</p>
        </div>
      </div>
      <div data-message-author-role="user" data-message-id="3">
        <div class="whitespace-pre-wrap">Can you help me with coding?</div>
      </div>
    `;
    
    const result = parseConversation();
    
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ role: 'user', content: 'Hello, how are you?' });
    expect(result[1]).toEqual({ role: 'assistant', content: 'I\'m doing well, thank you!\n\nHow can I help you today?' });
    expect(result[2]).toEqual({ role: 'user', content: 'Can you help me with coding?' });
  });

  test('should handle mixed valid and invalid messages', () => {
    document.body.innerHTML = `
      <div data-message-author-role="user" data-message-id="1">
        <div class="whitespace-pre-wrap">Valid user message</div>
      </div>
      <div data-message-author-role="invalid" data-message-id="2">
        <div class="whitespace-pre-wrap">Invalid role</div>
      </div>
      <div data-message-author-role="assistant" data-message-id="3">
        <div class="markdown prose">
          <p data-start="0" data-end="20">Valid assistant message</p>
        </div>
      </div>
      <div data-message-author-role="user" data-message-id="4">
        <div class="whitespace-pre-wrap">   </div>
      </div>
    `;
    
    const result = parseConversation();
    
    expect(result).toHaveLength(2);
    expect(result[0].content).toBe('Valid user message');
    expect(result[1].content).toBe('Valid assistant message');
  });

  test('should throw error when no message elements found', () => {
    document.body.innerHTML = '<div>No message elements</div>';
    
    expect(() => parseConversation()).toThrow('No conversation messages found on the page');
  });

  test('should throw error when no valid messages can be extracted', () => {
    document.body.innerHTML = `
      <div data-message-author-role="invalid">
        <div class="whitespace-pre-wrap">Invalid role</div>
      </div>
    `;
    
    expect(() => parseConversation()).toThrow('No valid conversation messages could be extracted from the page');
  });
});

describe('validateChatGPTPage', () => {
  beforeEach(() => {
    // Reset location mock
    Object.defineProperty(window, 'location', {
      value: { hostname: 'chatgpt.com' },
      writable: true
    });
    document.body.innerHTML = '';
  });

  test('should return true for valid ChatGPT page with messages', () => {
    document.body.innerHTML = `
      <div data-message-author-role="user">
        <div class="whitespace-pre-wrap">Test message</div>
      </div>
    `;
    
    const result = validateChatGPTPage();
    
    expect(result).toBe(true);
  });

  test('should return false for non-ChatGPT domain', () => {
    Object.defineProperty(window, 'location', {
      value: { hostname: 'example.com' },
      writable: true
    });
    
    const result = validateChatGPTPage();
    
    expect(result).toBe(false);
  });

  test('should return false for ChatGPT domain without messages', () => {
    document.body.innerHTML = '<div>No messages</div>';
    
    const result = validateChatGPTPage();
    
    expect(result).toBe(false);
  });
});

describe('getConversationStats', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  test('should return correct statistics', () => {
    document.body.innerHTML = `
      <div data-message-author-role="user">User message 1</div>
      <div data-message-author-role="assistant">Assistant message 1</div>
      <div data-message-author-role="user">User message 2</div>
      <div data-message-author-role="assistant">Assistant message 2</div>
      <div data-message-author-role="user">User message 3</div>
    `;
    
    const result = getConversationStats();
    
    expect(result).toEqual({
      totalMessages: 5,
      userMessages: 3,
      assistantMessages: 2,
      hasContent: true
    });
  });

  test('should return zero statistics for empty page', () => {
    const result = getConversationStats();
    
    expect(result).toEqual({
      totalMessages: 0,
      userMessages: 0,
      assistantMessages: 0,
      hasContent: false
    });
  });
});

describe('isConversationLoaded', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      value: { hostname: 'chatgpt.com' },
      writable: true
    });
    document.body.innerHTML = '';
  });

  test('should return true when conversation is loaded', () => {
    document.body.innerHTML = `
      <div data-message-author-role="user">
        <div class="whitespace-pre-wrap">Test message</div>
      </div>
    `;
    
    const result = isConversationLoaded();
    
    expect(result).toBe(true);
  });

  test('should return false when conversation is not loaded', () => {
    const result = isConversationLoaded();
    
    expect(result).toBe(false);
  });
});

describe('Error handling and edge cases', () => {
  test('should handle malformed DOM elements gracefully', () => {
    document.body.innerHTML = `
      <div data-message-author-role="user">
        <!-- Missing content structure -->
      </div>
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <p data-start="0" data-end="10">Valid message</p>
        </div>
      </div>
    `;
    
    const result = parseConversation();
    
    expect(result).toHaveLength(1);
    expect(result[0].content).toBe('Valid message');
  });

  test('should handle processing errors in individual messages', () => {
    // Mock console.warn to avoid noise in test output
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    
    document.body.innerHTML = `
      <div data-message-author-role="user">
        <div class="whitespace-pre-wrap">Valid message</div>
      </div>
      <div data-message-author-role="assistant">
        <!-- Malformed assistant message -->
        <div class="not-markdown-prose">Invalid structure</div>
      </div>
    `;
    
    const result = parseConversation();
    
    expect(result).toHaveLength(1);
    expect(result[0].content).toBe('Valid message');
    
    consoleSpy.mockRestore();
  });

  test('should handle non-HTMLElement nodes', () => {
    // Create a text node which is not an HTMLElement
    const textNode = document.createTextNode('text node');
    textNode.setAttribute = vi.fn(); // Mock to make it look like it has attributes
    
    document.body.innerHTML = `
      <div data-message-author-role="user">
        <div class="whitespace-pre-wrap">Valid message</div>
      </div>
    `;
    
    // This should not throw even with mixed node types
    const result = parseConversation();
    
    expect(result).toHaveLength(1);
    expect(result[0].content).toBe('Valid message');
  });
});