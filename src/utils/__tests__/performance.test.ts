/**
 * Performance tests for ChatGPT Export Extension
 * Tests memory management and optimization features
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { 
  ConversationMemoryManager, 
  ConversationPerformanceMonitor,
  parseConversation,
  extractUserMessage,
  extractAssistantMessage
} from '../dom-parser';
import { exportToMarkdown, exportToJSON } from '../export';
import type { ConversationMessage } from '../../types/types';

// Mock performance API
const mockPerformance = {
  now: vi.fn(() => Date.now()),
  memory: {
    usedJSHeapSize: 50 * 1024 * 1024 // 50MB
  }
};

Object.defineProperty(global, 'performance', {
  value: mockPerformance,
  writable: true
});

describe('Performance Optimizations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ConversationPerformanceMonitor.clear();
  });

  describe('ConversationMemoryManager', () => {
    it('should calculate approximate memory usage', () => {
      const memoryUsage = ConversationMemoryManager.getApproximateMemoryUsage();
      expect(memoryUsage).toBe(50); // 50MB as mocked
    });

    it('should determine optimal batch size based on memory usage', () => {
      // Test with high memory usage
      mockPerformance.memory.usedJSHeapSize = 60 * 1024 * 1024; // 60MB
      const smallBatch = ConversationMemoryManager.getOptimalBatchSize(1000);
      expect(smallBatch).toBe(25);

      // Test with normal memory usage
      mockPerformance.memory.usedJSHeapSize = 30 * 1024 * 1024; // 30MB
      const largeBatch = ConversationMemoryManager.getOptimalBatchSize(1000);
      expect(largeBatch).toBe(50);

      // Test with small conversation
      const normalBatch = ConversationMemoryManager.getOptimalBatchSize(100);
      expect(normalBatch).toBe(100);
    });

    it('should handle missing performance.memory gracefully', () => {
      const originalMemory = mockPerformance.memory;
      delete mockPerformance.memory;

      const memoryUsage = ConversationMemoryManager.getApproximateMemoryUsage();
      expect(memoryUsage).toBe(0);

      mockPerformance.memory = originalMemory;
    });
  });

  describe('ConversationPerformanceMonitor', () => {
    it('should track operation timing', () => {
      mockPerformance.now
        .mockReturnValueOnce(1000)
        .mockReturnValueOnce(1500);

      ConversationPerformanceMonitor.start('test_operation');
      const duration = ConversationPerformanceMonitor.end('test_operation');

      expect(duration).toBe(500);
      
      const metrics = ConversationPerformanceMonitor.getMetrics();
      expect(metrics.test_operation_start).toBe(1000);
      expect(metrics.test_operation_duration).toBe(500);
    });

    it('should clear metrics', () => {
      ConversationPerformanceMonitor.start('test');
      ConversationPerformanceMonitor.end('test');
      
      expect(Object.keys(ConversationPerformanceMonitor.getMetrics())).toHaveLength(2);
      
      ConversationPerformanceMonitor.clear();
      expect(Object.keys(ConversationPerformanceMonitor.getMetrics())).toHaveLength(0);
    });
  });

  describe('Large Conversation Handling', () => {
    // Create mock large conversation data
    const createLargeConversation = (messageCount: number): ConversationMessage[] => {
      const messages: ConversationMessage[] = [];
      for (let i = 0; i < messageCount; i++) {
        messages.push({
          role: i % 2 === 0 ? 'user' : 'assistant',
          content: `This is message ${i + 1}. `.repeat(50) // ~1KB per message
        });
      }
      return messages;
    };

    it('should handle large conversations efficiently in Markdown export', async () => {
      const largeConversation = createLargeConversation(500);
      
      ConversationPerformanceMonitor.start('large_markdown_export');
      const result = await exportToMarkdown(largeConversation);
      const duration = ConversationPerformanceMonitor.end('large_markdown_export');
      
      expect(result).toContain('## conversations');
      expect(result.split('### user').length - 1).toBe(250); // 250 user messages
      expect(result.split('### assistant').length - 1).toBe(250); // 250 assistant messages
      
      // Performance should be reasonable (less than 5 seconds for 500 messages)
      expect(duration).toBeLessThan(5000);
    });

    it('should handle large conversations efficiently in JSON export', () => {
      const largeConversation = createLargeConversation(1000);
      
      ConversationPerformanceMonitor.start('large_json_export');
      const result = exportToJSON(largeConversation);
      const duration = ConversationPerformanceMonitor.end('large_json_export');
      
      expect(result.conversations).toHaveLength(1000);
      expect(result.metadata.exportedAt).toBeDefined();
      
      // Performance should be reasonable (less than 2 seconds for 1000 messages)
      expect(duration).toBeLessThan(2000);
    });

    it('should validate memory usage with large conversations', () => {
      const largeConversation = createLargeConversation(200);
      
      // Simulate memory pressure
      mockPerformance.memory.usedJSHeapSize = 80 * 1024 * 1024; // 80MB
      
      const batchSize = ConversationMemoryManager.getOptimalBatchSize(largeConversation.length);
      expect(batchSize).toBe(25); // Should use smaller batches under memory pressure
      
      // Test cleanup
      expect(() => ConversationMemoryManager.cleanup()).not.toThrow();
    });
  });

  describe('DOM Parsing Performance', () => {
    beforeEach(() => {
      // Mock DOM elements for performance testing
      const mockElements = Array.from({ length: 100 }, (_, i) => {
        const element = document.createElement('div');
        element.setAttribute('data-message-author-role', i % 2 === 0 ? 'user' : 'assistant');
        element.setAttribute('data-message-id', `msg-${i}`);
        
        if (i % 2 === 0) {
          // User message
          const contentDiv = document.createElement('div');
          contentDiv.className = 'whitespace-pre-wrap';
          contentDiv.textContent = `User message ${i}`;
          element.appendChild(contentDiv);
        } else {
          // Assistant message
          const markdownDiv = document.createElement('div');
          markdownDiv.className = 'markdown prose';
          const paragraph = document.createElement('p');
          paragraph.setAttribute('data-start', '0');
          paragraph.textContent = `Assistant message ${i}`;
          markdownDiv.appendChild(paragraph);
          element.appendChild(markdownDiv);
        }
        
        return element;
      });

      // Mock querySelectorAll
      vi.spyOn(document, 'querySelectorAll').mockImplementation((selector) => {
        if (selector === '[data-message-author-role]') {
          return mockElements as any;
        }
        return [] as any;
      });
    });

    it('should parse conversations efficiently', () => {
      ConversationPerformanceMonitor.start('dom_parsing_performance');
      const messages = parseConversation();
      const duration = ConversationPerformanceMonitor.end('dom_parsing_performance');
      
      expect(messages).toHaveLength(100);
      expect(duration).toBeLessThan(1000); // Should complete in less than 1 second
    });

    it('should handle memory efficiently during parsing', () => {
      // Test with memory pressure
      mockPerformance.memory.usedJSHeapSize = 70 * 1024 * 1024; // 70MB
      
      const memoryBefore = ConversationMemoryManager.getApproximateMemoryUsage();
      const messages = parseConversation();
      
      expect(messages).toHaveLength(100);
      expect(memoryBefore).toBe(70); // Verify memory monitoring works
    });
  });

  describe('Export Performance', () => {
    it('should handle empty conversations gracefully', () => {
      expect(() => exportToMarkdown([])).toThrow('No messages to export');
      expect(() => exportToJSON([])).toThrow('No messages to export');
    });

    it('should filter invalid messages efficiently', () => {
      const mixedMessages = [
        { role: 'user', content: 'Valid message' },
        { role: 'invalid', content: 'Invalid role' } as any,
        { role: 'assistant', content: '' }, // Empty content
        { role: 'user', content: 'Another valid message' },
        null as any,
        undefined as any
      ];

      const markdownResult = exportToMarkdown(mixedMessages);
      expect(markdownResult).toContain('### user');
      expect(markdownResult.split('### user').length - 1).toBe(2); // Only 2 valid user messages

      const jsonResult = exportToJSON(mixedMessages);
      expect(jsonResult.conversations).toHaveLength(2); // Only 2 valid messages
    });

    it('should handle special characters in content efficiently', () => {
      const specialMessages: ConversationMessage[] = [
        { role: 'user', content: 'Message with `backticks` and ```code blocks```' },
        { role: 'assistant', content: 'Message with <html> tags and &entities;' },
        { role: 'user', content: 'Message with\nnewlines\nand\ttabs' }
      ];

      ConversationPerformanceMonitor.start('special_chars_export');
      const markdownResult = exportToMarkdown(specialMessages);
      const duration = ConversationPerformanceMonitor.end('special_chars_export');

      expect(markdownResult).toContain('## conversations');
      expect(duration).toBeLessThan(100); // Should be very fast for small content
    });
  });
});