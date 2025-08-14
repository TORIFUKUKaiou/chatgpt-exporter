/**
 * Comprehensive test suite for export utilities
 * Tests export functionality with various edge cases to ensure robustness
 * Requirements: 4.1 - Comprehensive testing for DOM parsing functions, export format generation, storage operations, and error handling
 */

import { describe, test, expect, vi } from 'vitest';
import { 
  findMaxConsecutiveBackticks, 
  determineBacktickCount, 
  exportToMarkdown,
  exportToJSON,
  downloadFile,
  generateExportFilename,
  getMimeType
} from '../export';
import type { ConversationMessage } from '../../types/types';

// Test Suite 1: findMaxConsecutiveBackticks utility function
describe('findMaxConsecutiveBackticks', () => {
  test('should return 0 for text without backticks', () => {
    expect(findMaxConsecutiveBackticks('no backticks here')).toBe(0);
  });

  test('should return 1 for single backticks', () => {
    expect(findMaxConsecutiveBackticks('`single`')).toBe(1);
  });

  test('should return 3 for triple backticks', () => {
    expect(findMaxConsecutiveBackticks('```triple```')).toBe(3);
  });

  test('should return maximum count for mixed backticks', () => {
    expect(findMaxConsecutiveBackticks('`single` and ```triple``` and ````four````')).toBe(4);
  });

  test('should handle edge cases', () => {
    expect(findMaxConsecutiveBackticks('')).toBe(0);
    expect(findMaxConsecutiveBackticks(null as any)).toBe(0);
    expect(findMaxConsecutiveBackticks(undefined as any)).toBe(0);
  });

  test('should handle extreme cases', () => {
    expect(findMaxConsecutiveBackticks('``````````')).toBe(10);
  });
});

// Test Suite 2: determineBacktickCount utility function
describe('determineBacktickCount', () => {
  test('should return minimum 4 for basic text', () => {
    expect(determineBacktickCount('Hello world')).toBe(4);
  });

  test('should return max + 1 for content with backticks', () => {
    expect(determineBacktickCount('```code```')).toBe(4);
    expect(determineBacktickCount('````four````')).toBe(5);
    expect(determineBacktickCount('``````six``````')).toBe(7);
  });

  test('should handle edge cases', () => {
    expect(determineBacktickCount('')).toBe(4);
    expect(determineBacktickCount(null as any)).toBe(4);
    expect(determineBacktickCount(undefined as any)).toBe(4);
  });
});

// Test Suite 3: exportToMarkdown function
describe('exportToMarkdown', () => {
  test('should export basic conversation correctly', () => {
    const messages: ConversationMessage[] = [
      { role: 'user', content: 'Hello world' },
      { role: 'assistant', content: 'Hi there! How can I help you today?' }
    ];
    
    const result = exportToMarkdown(messages);
    
    expect(result).toContain('## conversations');
    expect(result).toContain('### user');
    expect(result).toContain('### assistant');
    expect(result).toContain('Hello world');
    expect(result).toContain('Hi there! How can I help you today?');
    expect(result).toContain('````');
  });

  test('should handle content with headers safely', () => {
    const messages: ConversationMessage[] = [
      { role: 'user', content: '# This is a header\n## Another header' }
    ];
    
    const result = exportToMarkdown(messages);
    const lines = result.split('\n');
    
    expect(lines[0]).toBe('## conversations');
    expect(result).toContain('# This is a header');
    expect(result).toContain('## Another header');
  });

  test('should handle code blocks with appropriate backtick count', () => {
    const messages: ConversationMessage[] = [
      { role: 'user', content: '```javascript\nconsole.log("hello");\n```' }
    ];
    
    const result = exportToMarkdown(messages);
    
    expect(result).toContain('````');
    expect(result).toContain('```javascript');
  });

  test('should handle empty messages array', () => {
    expect(() => exportToMarkdown([])).toThrow('No messages to export');
  });

  test('should handle null/undefined input', () => {
    expect(() => exportToMarkdown(null as any)).toThrow('No messages to export');
  });

  test('should filter out invalid messages', () => {
    const messages: ConversationMessage[] = [
      { role: 'user', content: 'Valid message' },
      { role: 'invalid' as any, content: 'Invalid role' },
      { role: 'user', content: '' }, // Empty content
      { role: 'assistant', content: 'Another valid message' }
    ];
    
    const result = exportToMarkdown(messages);
    
    expect(result).toContain('Valid message');
    expect(result).toContain('Another valid message');
    expect(result).not.toContain('Invalid role');
  });

  test('should preserve multi-line content', () => {
    const messages: ConversationMessage[] = [
      { role: 'user', content: 'Line 1\nLine 2\nLine 3' }
    ];
    
    const result = exportToMarkdown(messages);
    
    expect(result).toContain('Line 1\nLine 2\nLine 3');
  });
});

// Test Suite 4: exportToJSON function
describe('exportToJSON', () => {
  test('should export basic conversation to JSON correctly', () => {
    const messages: ConversationMessage[] = [
      { role: 'user', content: 'Hello world' },
      { role: 'assistant', content: 'Hi there!' }
    ];
    
    const result = exportToJSON(messages);
    
    expect(result.conversations).toHaveLength(2);
    expect(result.conversations[0]).toEqual({ role: 'user', content: 'Hello world' });
    expect(result.conversations[1]).toEqual({ role: 'assistant', content: 'Hi there!' });
    expect(result.metadata.userLabel).toBe('user');
    expect(result.metadata.assistantLabel).toBe('assistant');
    expect(result.metadata.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  test('should handle empty messages array', () => {
    expect(() => exportToJSON([])).toThrow('No messages to export');
  });

  test('should handle null/undefined input', () => {
    expect(() => exportToJSON(null as any)).toThrow('No messages to export');
  });

  test('should filter out invalid messages', () => {
    const messages: ConversationMessage[] = [
      { role: 'user', content: 'Valid message' },
      { role: 'invalid' as any, content: 'Invalid role' },
      { role: 'user', content: '' }, // Empty content
      { role: 'assistant', content: 'Another valid message' }
    ];
    
    const result = exportToJSON(messages);
    
    expect(result.conversations).toHaveLength(2);
    expect(result.conversations[0].content).toBe('Valid message');
    expect(result.conversations[1].content).toBe('Another valid message');
  });

  test('should preserve timestamps if provided', () => {
    const messages: ConversationMessage[] = [
      { role: 'user', content: 'Hello', timestamp: '2024-01-01T12:00:00Z' }
    ];
    
    const result = exportToJSON(messages);
    
    expect(result.conversations[0].timestamp).toBe('2024-01-01T12:00:00Z');
  });
});

// Test Suite 5: downloadFile function
describe('downloadFile', () => {
  test('should use Chrome downloads API when available', () => {
    const mockDownload = vi.fn((options, callback) => {
      callback(123); // Mock download ID
    });
    global.chrome.downloads.download = mockDownload;

    downloadFile('test content', 'test.md', 'text/markdown');

    expect(mockDownload).toHaveBeenCalledWith(
      expect.objectContaining({
        filename: 'test.md',
        saveAs: false
      }),
      expect.any(Function)
    );
  });

  test('should handle Chrome downloads API errors', () => {
    const mockDownload = vi.fn((options, callback) => {
      global.chrome.runtime.lastError = { message: 'Download failed' };
      callback(null);
    });
    global.chrome.downloads.download = mockDownload;

    expect(() => {
      downloadFile('test content', 'test.md', 'text/markdown');
    }).toThrow('Download failed');
  });

  test('should validate inputs', () => {
    expect(() => downloadFile('', 'test.md', 'text/markdown')).toThrow('No content to download');
    expect(() => downloadFile('content', '', 'text/markdown')).toThrow('No filename specified');
  });
});

// Test Suite 6: Utility functions
describe('Utility functions', () => {
  test('generateExportFilename should create valid filenames', () => {
    const mdFilename = generateExportFilename('md');
    const jsonFilename = generateExportFilename('json');

    expect(mdFilename).toMatch(/^chatgpt-conversation-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.md$/);
    expect(jsonFilename).toMatch(/^chatgpt-conversation-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.json$/);
  });

  test('getMimeType should return correct MIME types', () => {
    expect(getMimeType('md')).toBe('text/markdown');
    expect(getMimeType('json')).toBe('application/json');
    expect(getMimeType('unknown' as any)).toBe('text/plain');
  });
});

// Test Suite 7: Error handling scenarios
describe('Error handling', () => {
  test('should handle malformed message objects', () => {
    const messages = [
      { role: 'user', content: 'Valid message' },
      { invalid: 'object' }, // Missing required fields
      null,
      undefined,
      { role: 'user', content: 'Another valid message' }
    ] as any;
    
    const result = exportToMarkdown(messages);
    
    expect(result).toContain('Valid message');
    expect(result).toContain('Another valid message');
  });

  test('should throw error when no valid messages exist', () => {
    const messages = [
      { role: 'invalid', content: 'Invalid role' },
      { role: 'user', content: '' }, // Empty content
      null
    ] as any;
    
    expect(() => exportToMarkdown(messages)).toThrow('No valid messages found to export');
  });

  test('should handle processing errors gracefully', () => {
    const messages: ConversationMessage[] = [
      { role: 'user', content: 'Valid message' },
      { role: 'assistant', content: 'Another valid message' }
    ];
    
    // This should not throw even with valid messages
    expect(() => exportToMarkdown(messages)).not.toThrow();
  });
});

// Test Suite 8: Performance and edge cases
describe('Performance and edge cases', () => {
  test('should handle large conversations efficiently', () => {
    const largeContent = 'This is a test message. '.repeat(1000);
    const messages: ConversationMessage[] = Array.from({ length: 100 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `${largeContent} Message ${i}`
    }));
    
    const startTime = Date.now();
    const result = exportToMarkdown(messages);
    const endTime = Date.now();
    
    expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second
    expect(result).toContain('## conversations');
    expect(result).toContain('Message 0');
    expect(result).toContain('Message 99');
  });

  test('should handle extreme backtick scenarios', () => {
    const extremeContent = '`'.repeat(20);
    const messages: ConversationMessage[] = [
      { role: 'user', content: extremeContent }
    ];
    
    const result = exportToMarkdown(messages);
    const backtickCount = determineBacktickCount(extremeContent);
    
    expect(backtickCount).toBe(21);
    expect(result).toContain('`'.repeat(21));
  });

  test('should handle mixed content types in single message', () => {
    const complexContent = `
# Header
Regular text with \`inline code\`

\`\`\`javascript
function test() {
  console.log("hello");
}
\`\`\`

More text with **bold** and *italic*.

\`\`\`\`markdown
# Nested markdown
\`\`\`code\`\`\`
\`\`\`\`
    `;
    
    const messages: ConversationMessage[] = [
      { role: 'user', content: complexContent }
    ];
    
    const result = exportToMarkdown(messages);
    
    expect(result).toContain('## conversations');
    expect(result).toContain('### user');
    expect(result).toContain(complexContent);
  });
});