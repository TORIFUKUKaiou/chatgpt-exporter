/**
 * End-to-end test suite for ChatGPT Export Extension
 * Tests complete export flow, format verification, settings persistence, and domain restrictions
 * Requirements: 1.3, 2.2, 3.4, 5.1, 5.3
 */

import { describe, test, expect, beforeEach, vi, afterEach } from 'vitest';
import type { ConversationMessage, ExportSettings, ChromeMessage, ChromeResponse } from '../../types/types';

// Import modules to test
import { exportToMarkdown, exportToJSON, downloadFile } from '../export';
import ChromeStorageManager from '../storage';

// Sample conversation data for testing
const SAMPLE_CONVERSATION: ConversationMessage[] = [
  {
    role: 'user',
    content: 'Hello, can you help me with JavaScript?'
  },
  {
    role: 'assistant',
    content: 'Of course! I\'d be happy to help you with JavaScript.\n\nWhat specific topic or problem would you like assistance with?'
  },
  {
    role: 'user',
    content: 'Can you explain async/await?'
  },
  {
    role: 'assistant',
    content: 'Async/await is a syntax that makes working with promises easier.\n\nHere\'s a simple example:\n```javascript\nasync function fetchData() {\n  const response = await fetch(\'/api/data\');\n  return response.json();\n}\n```\n\nThe \'async\' keyword makes a function return a promise.'
  }
];

describe('End-to-End Export Functionality', () => {
  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();
    global.chrome.runtime.lastError = null;
  });

  describe('Complete Export Flow - Markdown Format', () => {
    test('should export conversation to Markdown format correctly', async () => {
      // Requirements: 1.3 - Test complete export flow on actual ChatGPT conversations
      
      // Step 1: Use sample conversation data
      const messages = SAMPLE_CONVERSATION;
      
      expect(messages).toHaveLength(4);
      expect(messages[0]).toEqual({
        role: 'user',
        content: 'Hello, can you help me with JavaScript?'
      });
      expect(messages[1]).toEqual({
        role: 'assistant',
        content: 'Of course! I\'d be happy to help you with JavaScript.\n\nWhat specific topic or problem would you like assistance with?'
      });
      expect(messages[2]).toEqual({
        role: 'user',
        content: 'Can you explain async/await?'
      });
      expect(messages[3]).toEqual({
        role: 'assistant',
        content: 'Async/await is a syntax that makes working with promises easier.\n\nHere\'s a simple example:\n```javascript\nasync function fetchData() {\n  const response = await fetch(\'/api/data\');\n  return response.json();\n}\n```\n\nThe \'async\' keyword makes a function return a promise.'
      });

      // Step 2: Export to Markdown
      const markdownContent = exportToMarkdown(messages);
      
      // Verify Markdown format matches requirements specification
      expect(markdownContent).toContain('## conversations');
      expect(markdownContent).toContain('### user');
      expect(markdownContent).toContain('### assistant');
      expect(markdownContent).toContain('Hello, can you help me with JavaScript?');
      expect(markdownContent).toContain('Of course! I\'d be happy to help you with JavaScript.');
      expect(markdownContent).toContain('Can you explain async/await?');
      expect(markdownContent).toContain('Async/await is a syntax that makes working with promises easier.');

      // Verify code block wrapping
      expect(markdownContent).toMatch(/````[\s\S]*Hello, can you help me with JavaScript\?[\s\S]*````/);
      
      // Step 3: Test download functionality
      global.chrome.downloads.download.mockImplementation((options, callback) => {
        callback(123); // Mock successful download
      });

      downloadFile(markdownContent, 'test-conversation.md', 'text/markdown');
      
      expect(global.chrome.downloads.download).toHaveBeenCalledWith(
        expect.objectContaining({
          filename: 'test-conversation.md',
          saveAs: false
        }),
        expect.any(Function)
      );
    });

    test('should handle complex Markdown content with code blocks safely', () => {
      // Requirements: 1.3 - Verify Markdown format output matches requirements specification
      
      // Create a conversation with complex content including code blocks
      const complexMessages: ConversationMessage[] = [
        {
          role: 'user',
          content: 'Show me a React component with ```jsx code blocks```'
        },
        {
          role: 'assistant',
          content: 'Here\'s a React component:\n\n```jsx\nfunction MyComponent() {\n  return <div>Hello World</div>;\n}\n```'
        }
      ];
      
      const markdownContent = exportToMarkdown(complexMessages);
      
      // Verify that the content is properly escaped with appropriate backtick count
      expect(markdownContent).toContain('## conversations');
      expect(markdownContent).toContain('Show me a React component with ```jsx code blocks```');
      expect(markdownContent).toContain('```jsx');
      expect(markdownContent).toContain('function MyComponent()');
      
      // Verify that the code blocks are properly wrapped with sufficient backticks
      const backtickMatches = markdownContent.match(/`{4,}/g);
      expect(backtickMatches).toBeTruthy();
      expect(backtickMatches!.some(match => match.length >= 4)).toBe(true);
    });
  });

  describe('Complete Export Flow - JSON Format', () => {
    test('should export conversation to JSON format correctly', () => {
      // Requirements: 2.2 - Verify JSON format output with correct metadata structure
      
      // Step 1: Use sample conversation data
      const messages = SAMPLE_CONVERSATION;
      
      // Step 2: Export to JSON
      const jsonData = exportToJSON(messages);
      
      // Verify JSON structure matches requirements
      expect(jsonData).toHaveProperty('conversations');
      expect(jsonData).toHaveProperty('metadata');
      
      expect(jsonData.conversations).toHaveLength(4);
      expect(jsonData.conversations[0]).toEqual({
        role: 'user',
        content: 'Hello, can you help me with JavaScript?'
      });
      expect(jsonData.conversations[1]).toEqual({
        role: 'assistant',
        content: 'Of course! I\'d be happy to help you with JavaScript.\n\nWhat specific topic or problem would you like assistance with?'
      });
      
      // Verify metadata structure
      expect(jsonData.metadata).toEqual({
        exportedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
        userLabel: 'user',
        assistantLabel: 'assistant'
      });
      
      // Step 3: Test JSON serialization
      const jsonString = JSON.stringify(jsonData, null, 2);
      expect(() => JSON.parse(jsonString)).not.toThrow();
      
      const parsedData = JSON.parse(jsonString);
      expect(parsedData.conversations).toHaveLength(4);
      expect(parsedData.metadata.userLabel).toBe('user');
      expect(parsedData.metadata.assistantLabel).toBe('assistant');
    });

    test('should handle JSON export with timestamps when available', () => {
      // Requirements: 2.2 - Test timestamp handling in JSON export
      
      const messages: ConversationMessage[] = [
        { role: 'user', content: 'Hello', timestamp: '2024-01-01T12:00:00Z' },
        { role: 'assistant', content: 'Hi there!', timestamp: '2024-01-01T12:01:00Z' }
      ];
      
      const jsonData = exportToJSON(messages);
      
      expect(jsonData.conversations[0].timestamp).toBe('2024-01-01T12:00:00Z');
      expect(jsonData.conversations[1].timestamp).toBe('2024-01-01T12:01:00Z');
    });
  });

  describe('Format Selection and Settings Persistence', () => {
    test('should persist format selection across sessions', async () => {
      // Requirements: 3.4 - Test format selection and settings persistence
      
      // Mock storage operations
      let storedSettings: ExportSettings = { format: 'md' };
      global.chrome.storage.local.get.mockImplementation((key) => {
        if (key === 'exportSettings') {
          return Promise.resolve({ exportSettings: storedSettings });
        }
        return Promise.resolve({});
      });
      
      global.chrome.storage.local.set.mockImplementation((data) => {
        if (data.exportSettings) {
          storedSettings = data.exportSettings;
        }
        return Promise.resolve();
      });
      
      // Test initial default settings
      const initialSettings = await ChromeStorageManager.loadSettings();
      expect(initialSettings.format).toBe('md');
      
      // Test saving new settings
      const newSettings: ExportSettings = { format: 'json' };
      const saveResult = await ChromeStorageManager.saveSettings(newSettings);
      expect(saveResult).toBe(true);
      
      // Test loading saved settings
      const loadedSettings = await ChromeStorageManager.loadSettings();
      expect(loadedSettings.format).toBe('json');
      
      // Test format persistence affects export behavior
      const messages = SAMPLE_CONVERSATION;
      
      // Export with JSON format
      const jsonData = exportToJSON(messages);
      expect(jsonData.conversations).toHaveLength(4);
      expect(jsonData.metadata.userLabel).toBe('user');
      
      // Change back to Markdown format
      const mdSettings: ExportSettings = { format: 'md' };
      await ChromeStorageManager.saveSettings(mdSettings);
      
      const finalSettings = await ChromeStorageManager.loadSettings();
      expect(finalSettings.format).toBe('md');
    });

    test('should handle settings corruption gracefully', async () => {
      // Requirements: 3.4 - Test error handling in settings persistence
      
      // Mock corrupted settings
      global.chrome.storage.local.get.mockResolvedValue({
        exportSettings: { format: 'invalid_format' }
      });
      
      global.chrome.storage.local.set.mockResolvedValue(undefined);
      
      // Should return default settings when corrupted data is found
      const settings = await ChromeStorageManager.loadSettings();
      expect(settings.format).toBe('md');
      
      // Should have attempted to save corrected settings
      expect(global.chrome.storage.local.set).toHaveBeenCalledWith({
        exportSettings: { format: 'md' }
      });
    });
  });

  describe('Domain Restrictions and Error Handling', () => {
    test('should handle empty conversation data', () => {
      // Requirements: 5.3 - Test error handling
      
      expect(() => exportToMarkdown([])).toThrow('No messages to export');
      expect(() => exportToJSON([])).toThrow('No messages to export');
    });

    test('should handle invalid message data', () => {
      // Requirements: 5.3 - Test error handling
      
      const invalidMessages = [
        { role: 'invalid' as any, content: 'Invalid role' },
        { role: 'user', content: '' }, // Empty content
        null,
        undefined
      ] as any;
      
      expect(() => exportToMarkdown(invalidMessages)).toThrow('No valid messages found to export');
      expect(() => exportToJSON(invalidMessages)).toThrow('No valid messages found to export');
    });

    test('should handle Chrome API failures gracefully', async () => {
      // Requirements: 5.3 - Test error handling
      
      // Mock Chrome API failures
      global.chrome.downloads.download.mockImplementation((options, callback) => {
        global.chrome.runtime.lastError = { message: 'Download failed' };
        callback(null);
      });
      
      const messages = SAMPLE_CONVERSATION;
      const content = exportToMarkdown(messages);
      
      expect(() => {
        downloadFile(content, 'test.md', 'text/markdown');
      }).toThrow('Download failed');
    });

    test('should handle storage API failures', async () => {
      // Requirements: 5.3 - Test error handling
      
      // Mock storage failures
      global.chrome.storage.local.get.mockRejectedValue(new Error('Storage unavailable'));
      global.chrome.storage.local.set.mockRejectedValue(new Error('Storage unavailable'));
      
      // Should return default settings on storage failure
      const settings = await ChromeStorageManager.loadSettings();
      expect(settings.format).toBe('md');
      
      // Should handle save failures gracefully
      const saveResult = await ChromeStorageManager.saveSettings({ format: 'json' });
      expect(saveResult).toBe(false);
    });
  });

  describe('Content Script Integration', () => {
    test('should simulate complete popup-to-content-script communication', async () => {
      // Requirements: 1.3, 5.3 - Test complete export flow and error handling
      
      // Mock tab query
      global.chrome.tabs.query.mockResolvedValue([{
        id: 1,
        url: 'https://chatgpt.com/c/test-conversation',
        active: true
      }]);
      
      // Mock content script response
      global.chrome.tabs.sendMessage.mockImplementation((tabId, message) => {
        if (message.action === 'validateDomain') {
          return Promise.resolve({
            success: true,
            data: {
              isValidDomain: true,
              isValidPage: true,
              stats: { totalMessages: 4, userMessages: 2, assistantMessages: 2, hasContent: true }
            }
          });
        } else if (message.action === 'export') {
          return Promise.resolve({
            success: true,
            data: SAMPLE_CONVERSATION
          });
        }
        return Promise.resolve({ success: false, error: 'Unknown action' });
      });
      
      // Simulate popup export flow
      const [tab] = await global.chrome.tabs.query({ active: true, currentWindow: true });
      expect(tab.id).toBe(1);
      expect(tab.url).toContain('chatgpt.com');
      
      // Validate domain
      const domainValidation = await global.chrome.tabs.sendMessage(tab.id, { action: 'validateDomain' });
      expect(domainValidation.success).toBe(true);
      expect(domainValidation.data.isValidDomain).toBe(true);
      expect(domainValidation.data.isValidPage).toBe(true);
      
      // Export conversation
      const exportResponse = await global.chrome.tabs.sendMessage(tab.id, { 
        action: 'export',
        data: { settings: { format: 'md' } }
      });
      expect(exportResponse.success).toBe(true);
      expect(exportResponse.data).toHaveLength(4);
      
      // Generate export content
      const markdownContent = exportToMarkdown(exportResponse.data);
      expect(markdownContent).toContain('## conversations');
      expect(markdownContent).toContain('Hello, can you help me with JavaScript?');
    });

    test('should handle content script errors properly', async () => {
      // Requirements: 5.3 - Test error handling
      
      global.chrome.tabs.query.mockResolvedValue([{
        id: 1,
        url: 'https://chatgpt.com/c/test-conversation',
        active: true
      }]);
      
      // Mock content script error
      global.chrome.tabs.sendMessage.mockRejectedValue(new Error('Content script not available'));
      
      const [tab] = await global.chrome.tabs.query({ active: true, currentWindow: true });
      
      try {
        await global.chrome.tabs.sendMessage(tab.id, { action: 'export' });
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).toBe('Content script not available');
      }
    });
  });

  describe('Performance and Edge Cases', () => {
    test('should handle large conversations efficiently', () => {
      // Requirements: 1.3 - Test with various conversation lengths
      
      // Generate large conversation data
      const largeConversation: ConversationMessage[] = [];
      for (let i = 0; i < 100; i++) {
        const role = i % 2 === 0 ? 'user' : 'assistant';
        largeConversation.push({
          role,
          content: `${role} message ${i}: ${'This is a longer message content. '.repeat(10)}`
        });
      }
      
      const startTime = Date.now();
      const markdownContent = exportToMarkdown(largeConversation);
      const exportTime = Date.now() - startTime;
      
      expect(exportTime).toBeLessThan(500); // Should complete within 500ms
      expect(markdownContent).toContain('## conversations');
      expect(markdownContent).toContain('user message 0');
      expect(markdownContent).toContain('assistant message 99');
      
      // Test JSON export performance
      const jsonStartTime = Date.now();
      const jsonData = exportToJSON(largeConversation);
      const jsonTime = Date.now() - jsonStartTime;
      
      expect(jsonTime).toBeLessThan(200); // Should complete within 200ms
      expect(jsonData.conversations).toHaveLength(100);
    });

    test('should handle special characters and encoding correctly', () => {
      // Requirements: 1.3 - Test with special characters
      
      const specialMessages: ConversationMessage[] = [
        {
          role: 'user',
          content: 'Special chars: <script>alert(\'xss\')</script> & "quotes" \'apostrophe\''
        },
        {
          role: 'assistant',
          content: 'Unicode: 🚀 emoji, 中文字符, العربية, русский\n\nMath: ∑ ∫ ∞ ≠ ≤ ≥ ± × ÷'
        }
      ];
      
      // Test export handles special characters
      const markdownContent = exportToMarkdown(specialMessages);
      expect(markdownContent).toContain('<script>alert(\'xss\')</script>');
      expect(markdownContent).toContain('🚀 emoji, 中文字符');
      
      const jsonData = exportToJSON(specialMessages);
      expect(jsonData.conversations[0].content).toContain('<script>alert(\'xss\')</script>');
      expect(jsonData.conversations[1].content).toContain('🚀 emoji, 中文字符');
    });

    test('should handle mixed valid and invalid messages', () => {
      // Requirements: 5.3 - Test edge cases
      
      const mixedMessages = [
        { role: 'user', content: 'Valid message' },
        { role: 'invalid' as any, content: 'Invalid role' },
        { role: 'user', content: '' }, // Empty content
        { role: 'assistant', content: 'Another valid message' },
        null,
        undefined
      ] as any;
      
      // Should filter out invalid messages and process valid ones
      const markdownContent = exportToMarkdown(mixedMessages);
      expect(markdownContent).toContain('Valid message');
      expect(markdownContent).toContain('Another valid message');
      expect(markdownContent).not.toContain('Invalid role');
      
      const jsonData = exportToJSON(mixedMessages);
      expect(jsonData.conversations).toHaveLength(2);
      expect(jsonData.conversations[0].content).toBe('Valid message');
      expect(jsonData.conversations[1].content).toBe('Another valid message');
    });
  });
});