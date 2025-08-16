/**
 * Tests for markdown conversion integration in DOM parser
 * Task 3.7: Markdown conversion integration and testing
 * Requirements: 3.1-3.25
 */

import { describe, test, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { extractTextContent, htmlToMarkdown, ExtractionOptions } from '../dom';

// Mock the performance monitoring and logging functions
const mockConversationPerformanceMonitor = {
  start: () => {},
  end: () => 0,
  getMetrics: () => ({}),
};

const mockDOMParsingLogger = {
  logContentExtraction: () => {},
  logSelectorStrategy: () => {},
};

// Make them available globally
(global as any).ConversationPerformanceMonitor = mockConversationPerformanceMonitor;
(global as any).DOMParsingLogger = mockDOMParsingLogger;

describe('Markdown Conversion Integration', () => {
  let dom: JSDOM;
  let document: Document;

  beforeEach(() => {
    dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
    document = dom.window.document;
    global.document = document;
    global.window = dom.window as any;
  });

  describe('extractTextContent with markdown conversion', () => {
    test('should convert HTML to markdown for assistant messages', () => {
      // Create test element with HTML content
      const element = document.createElement('div');
      element.innerHTML = `
        <h2>Test Heading</h2>
        <p>This is a <strong>bold</strong> and <em>italic</em> text.</p>
        <ul>
          <li>First item</li>
          <li>Second item</li>
        </ul>
        <pre><code>console.log("test");</code></pre>
      `;

      const options: ExtractionOptions = {
        role: 'assistant',
        preserveMarkdown: true,
        decodeEntities: true,
      };

      const result = extractTextContent(element, options);

      expect(result.success).toBe(true);
      expect(result.content).toContain('## Test Heading');
      expect(result.content).toContain('**bold**');
      expect(result.content).toContain('*italic*');
      expect(result.content).toContain('- First item');
      expect(result.content).toContain('- Second item');
      expect(result.content).toContain('console.log("test")');
      // Code blocks should be wrapped in backticks
      expect(result.content).toMatch(/```/);
      console.log('Actual content:', result.content);
    });

    test('should not apply markdown conversion for user messages', () => {
      const element = document.createElement('div');
      element.innerHTML = '<p>This is <strong>user</strong> content.</p>';

      const options: ExtractionOptions = {
        role: 'user',
        preserveMarkdown: false,
        decodeEntities: true,
      };

      const result = extractTextContent(element, options);

      expect(result.success).toBe(true);
      // Should not contain markdown formatting for user messages
      expect(result.content).not.toContain('**user**');
      expect(result.content).toContain('user');
    });

    test('should handle complex HTML structures', () => {
      const element = document.createElement('div');
      element.innerHTML = `
        <h1>Main Title</h1>
        <blockquote>This is a quote</blockquote>
        <table>
          <tr><th>Header 1</th><th>Header 2</th></tr>
          <tr><td>Cell 1</td><td>Cell 2</td></tr>
        </table>
        <a href="https://example.com">Link text</a>
      `;

      const options: ExtractionOptions = {
        role: 'assistant',
        preserveMarkdown: true,
        decodeEntities: true,
      };

      const result = extractTextContent(element, options);

      expect(result.success).toBe(true);
      expect(result.content).toContain('# Main Title');
      expect(result.content).toContain('> This is a quote');
      expect(result.content).toContain('[Link text](https://example.com)');
      // Table conversion should be handled
      expect(result.content).toContain('Header 1');
      expect(result.content).toContain('Cell 1');
    });

    test('should fallback gracefully when markdown conversion fails', () => {
      const element = document.createElement('div');
      element.innerHTML = '<p>Simple content</p>';

      // Mock htmlToMarkdown to throw an error
      const originalHtmlToMarkdown = htmlToMarkdown;
      (global as any).htmlToMarkdown = () => {
        throw new Error('Conversion failed');
      };

      const options: ExtractionOptions = {
        role: 'assistant',
        preserveMarkdown: true,
        decodeEntities: true,
      };

      const result = extractTextContent(element, options);

      expect(result.success).toBe(true);
      expect(result.content).toContain('Simple content');

      // Restore original function
      (global as any).htmlToMarkdown = originalHtmlToMarkdown;
    });

    test('should handle HTML entities correctly', () => {
      const element = document.createElement('div');
      element.innerHTML = '<p>Test &amp; example with &nbsp; spaces and &lt;code&gt;</p>';

      const options: ExtractionOptions = {
        role: 'assistant',
        preserveMarkdown: true,
        decodeEntities: true,
      };

      const result = extractTextContent(element, options);

      expect(result.success).toBe(true);
      expect(result.content).toContain('Test & example');
      expect(result.content).toContain(' spaces');
      expect(result.content).toContain('<code>');
    });

    test('should preserve existing code block handling', () => {
      const element = document.createElement('div');
      element.innerHTML =
        '<pre><code>' +
        'function test() {\n' +
        '  console.log("with ``` backticks");\n' +
        '  return true;\n' +
        '}' +
        '</code></pre>';

      const options: ExtractionOptions = {
        role: 'assistant',
        preserveMarkdown: true,
        decodeEntities: true,
      };

      const result = extractTextContent(element, options);

      expect(result.success).toBe(true);
      // Should contain the code content
      expect(result.content).toContain('function test()');
      expect(result.content).toContain('console.log("with');
      expect(result.content).toContain('backticks")');
      // Should be wrapped in code blocks
      expect(result.content).toMatch(/```/);
      console.log('Code block content:', result.content);
    });
  });

  describe('Integration with existing exportToMarkdown function', () => {
    test('should not conflict with exportToMarkdown wrapping', () => {
      // This test ensures that the markdown conversion in extractTextContent
      // doesn't conflict with the existing exportToMarkdown function
      const element = document.createElement('div');
      element.innerHTML = '<h2>Test</h2><p>Content</p>';

      const options: ExtractionOptions = {
        role: 'assistant',
        preserveMarkdown: true,
        decodeEntities: true,
      };

      const result = extractTextContent(element, options);

      expect(result.success).toBe(true);
      // The content should be converted to markdown
      expect(result.content).toContain('## Test');
      expect(result.content).toContain('Content');

      // But it should not be wrapped in code blocks (that's exportToMarkdown's job)
      expect(result.content).not.toMatch(/^```/);
      expect(result.content).not.toMatch(/```$/);
    });
  });

  describe('Performance and error handling', () => {
    test('should handle empty elements gracefully', () => {
      const element = document.createElement('div');
      element.innerHTML = '';

      const options: ExtractionOptions = {
        role: 'assistant',
        preserveMarkdown: true,
        decodeEntities: true,
      };

      const result = extractTextContent(element, options);

      expect(result.success).toBe(false);
      expect(result.content).toBe('');
    });

    test('should handle malformed HTML', () => {
      const element = document.createElement('div');
      element.innerHTML = '<p>Unclosed paragraph<strong>Bold without close';

      const options: ExtractionOptions = {
        role: 'assistant',
        preserveMarkdown: true,
        decodeEntities: true,
      };

      const result = extractTextContent(element, options);

      expect(result.success).toBe(true);
      expect(result.content.length).toBeGreaterThan(0);
    });

    test('should maintain performance with large content', () => {
      const element = document.createElement('div');
      const largeContent = Array(100)
        .fill('<p>Test paragraph with <strong>bold</strong> text.</p>')
        .join('');
      element.innerHTML = largeContent;

      const options: ExtractionOptions = {
        role: 'assistant',
        preserveMarkdown: true,
        decodeEntities: true,
      };

      const startTime = performance.now();
      const result = extractTextContent(element, options);
      const endTime = performance.now();

      expect(result.success).toBe(true);
      expect(result.content.length).toBeGreaterThan(0);
      // Should complete within reasonable time (less than 100ms for 100 paragraphs)
      expect(endTime - startTime).toBeLessThan(100);
    });
  });
});
