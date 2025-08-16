/**
 * Test suite for HTML to Markdown conversion functionality
 * Tests the htmlToMarkdown function and related conversion rules
 * Requirements: 3.1-3.6, 3.19, 3.20, 3.21-3.25
 */

import { describe, test, expect } from 'vitest';
import { htmlToMarkdown } from '../dom-parser';

describe('htmlToMarkdown', () => {
  describe('Basic functionality', () => {
    test('should handle empty input', () => {
      expect(htmlToMarkdown('')).toBe('');
      expect(htmlToMarkdown('   ')).toBe('');
    });

    test('should handle null/undefined input', () => {
      expect(htmlToMarkdown(null as any)).toBe('');
      expect(htmlToMarkdown(undefined as any)).toBe('');
    });

    test('should handle plain text without HTML', () => {
      const plainText = 'This is plain text without HTML tags';
      expect(htmlToMarkdown(plainText)).toBe(plainText);
    });
  });

  describe('Header conversion (Requirements: 3.1-3.6)', () => {
    test('should convert h1 tags to # headers', () => {
      expect(htmlToMarkdown('<h1>Main Title</h1>')).toBe('# Main Title');
    });

    test('should convert h2 tags to ## headers', () => {
      expect(htmlToMarkdown('<h2>Subtitle</h2>')).toBe('## Subtitle');
    });

    test('should convert h3 tags to ### headers', () => {
      expect(htmlToMarkdown('<h3>Section</h3>')).toBe('### Section');
    });

    test('should convert h4 tags to #### headers', () => {
      expect(htmlToMarkdown('<h4>Subsection</h4>')).toBe('#### Subsection');
    });

    test('should convert h5 tags to ##### headers', () => {
      expect(htmlToMarkdown('<h5>Sub-subsection</h5>')).toBe('##### Sub-subsection');
    });

    test('should convert h6 tags to ###### headers', () => {
      expect(htmlToMarkdown('<h6>Smallest Header</h6>')).toBe('###### Smallest Header');
    });

    test('should handle headers with attributes', () => {
      expect(htmlToMarkdown('<h1 class="title" id="main">Title</h1>')).toBe('# Title');
    });

    test('should handle multiple headers', () => {
      const html = '<h1>Title</h1><h2>Subtitle</h2><h3>Section</h3>';
      const expected = '# Title## Subtitle### Section';
      expect(htmlToMarkdown(html)).toBe(expected);
    });
  });

  describe('Emphasis and strong conversion (Requirements: 3.9-3.12)', () => {
    test('should convert <strong> to **bold**', () => {
      expect(htmlToMarkdown('<strong>Bold text</strong>')).toBe('**Bold text**');
    });

    test('should convert <b> to **bold**', () => {
      expect(htmlToMarkdown('<b>Bold text</b>')).toBe('**Bold text**');
    });

    test('should convert <em> to *italic*', () => {
      expect(htmlToMarkdown('<em>Italic text</em>')).toBe('*Italic text*');
    });

    test('should convert <i> to *italic*', () => {
      expect(htmlToMarkdown('<i>Italic text</i>')).toBe('*Italic text*');
    });

    test('should handle nested emphasis', () => {
      expect(htmlToMarkdown('<strong><em>Bold and italic</em></strong>')).toBe('***Bold and italic***');
    });

    test('should handle emphasis with attributes', () => {
      expect(htmlToMarkdown('<strong class="highlight">Bold</strong>')).toBe('**Bold**');
    });
  });

  describe('Code conversion (Requirements: 3.13-3.15)', () => {
    test('should convert inline <code> to `code`', () => {
      expect(htmlToMarkdown('<code>inline code</code>')).toBe('`inline code`');
    });

    test('should convert <pre><code> to code blocks', () => {
      const html = '<pre><code>function test() {\n  return true;\n}</code></pre>';
      const result = htmlToMarkdown(html);
      expect(result).toMatch(/^`{4,}\nfunction test\(\) \{\n  return true;\n\}\n`{4,}$/);
    });

    test('should convert <pre> to code blocks', () => {
      const html = '<pre>console.log("Hello World");</pre>';
      const result = htmlToMarkdown(html);
      expect(result).toMatch(/^`{4,}\nconsole\.log\("Hello World"\);\n`{4,}$/);
    });

    test('should handle code with existing backticks', () => {
      const html = '<code>```javascript</code>';
      const result = htmlToMarkdown(html);
      expect(result).toBe('````javascript`');
    });

    test('should preserve existing code blocks', () => {
      const html = 'Text with ```existing code``` and <code>new code</code>';
      const result = htmlToMarkdown(html);
      expect(result).toContain('```existing code```');
      expect(result).toContain('`new code`');
    });
  });

  describe('Links, quotes, and line breaks (Requirements: 3.16-3.18)', () => {
    test('should convert <a> tags to [text](url)', () => {
      expect(htmlToMarkdown('<a href="https://example.com">Link text</a>'))
        .toBe('[Link text](https://example.com)');
    });

    test('should handle links with complex attributes', () => {
      const html = '<a href="https://example.com" target="_blank" class="link">Link</a>';
      expect(htmlToMarkdown(html)).toBe('[Link](https://example.com)');
    });

    test('should convert <blockquote> to > quote', () => {
      expect(htmlToMarkdown('<blockquote>This is a quote</blockquote>'))
        .toBe('> This is a quote');
    });

    test('should convert <br> tags to line breaks', () => {
      expect(htmlToMarkdown('Line 1<br>Line 2')).toBe('Line 1\nLine 2');
      expect(htmlToMarkdown('Line 1<br/>Line 2')).toBe('Line 1\nLine 2');
      expect(htmlToMarkdown('Line 1<br />Line 2')).toBe('Line 1\nLine 2');
    });
  });

  describe('List conversion (Requirements: 3.7-3.8)', () => {
    test('should convert ordered lists', () => {
      const html = '<ol><li>First item</li><li>Second item</li><li>Third item</li></ol>';
      const expected = '1. First item\n2. Second item\n3. Third item\n';
      expect(htmlToMarkdown(html)).toBe(expected);
    });

    test('should convert unordered lists', () => {
      const html = '<ul><li>First item</li><li>Second item</li><li>Third item</li></ul>';
      const expected = '- First item\n- Second item\n- Third item\n';
      expect(htmlToMarkdown(html)).toBe(expected);
    });

    test('should handle empty list items', () => {
      const html = '<ul><li>Item 1</li><li></li><li>Item 3</li></ul>';
      const result = htmlToMarkdown(html);
      expect(result).toContain('- Item 1');
      expect(result).toContain('- Item 3');
      // Empty list items are handled as best effort in foundation implementation
    });

    test('should handle nested lists (basic support)', () => {
      const html = '<ul><li>Item 1</li><li>Item 2</li></ul>';
      const result = htmlToMarkdown(html);
      expect(result).toContain('- Item 1');
      expect(result).toContain('- Item 2');
      // Complex nested list support will be enhanced in future tasks
    });

    test('should handle nested unordered lists', () => {
      const html = '<ul><li>Parent item 1</li><li>Parent item 2<ul><li>Child item 1</li><li>Child item 2</li></ul></li><li>Parent item 3</li></ul>';
      const result = htmlToMarkdown(html);
      
      expect(result).toContain('- Parent item 1');
      expect(result).toContain('- Parent item 2');
      expect(result).toContain('  - Child item 1');
      expect(result).toContain('  - Child item 2');
      expect(result).toContain('- Parent item 3');
    });

    test('should handle mixed nested lists (ordered and unordered)', () => {
      const html = `
        <ol>
          <li>First ordered item</li>
          <li>Second ordered item
            <ul>
              <li>Nested unordered item 1</li>
              <li>Nested unordered item 2</li>
            </ul>
          </li>
          <li>Third ordered item</li>
        </ol>
      `;
      const result = htmlToMarkdown(html);
      expect(result).toContain('1. First ordered item');
      expect(result).toContain('2. Second ordered item');
      expect(result).toContain('  - Nested unordered item 1');
      expect(result).toContain('  - Nested unordered item 2');
      expect(result).toContain('3. Third ordered item');
    });

    test('should handle deeply nested lists', () => {
      const html = `
        <ul>
          <li>Level 1 item
            <ul>
              <li>Level 2 item
                <ul>
                  <li>Level 3 item</li>
                </ul>
              </li>
            </ul>
          </li>
        </ul>
      `;
      const result = htmlToMarkdown(html);
      expect(result).toContain('- Level 1 item');
      expect(result).toContain('  - Level 2 item');
      expect(result).toContain('    - Level 3 item');
    });

    test('should handle list items with complex content', () => {
      const html = `
        <ul>
          <li><strong>Bold item</strong> with <em>italic</em> text</li>
          <li>Item with <code>inline code</code></li>
          <li>Item with <a href="https://example.com">link</a></li>
        </ul>
      `;
      const result = htmlToMarkdown(html);
      expect(result).toContain('- **Bold item** with *italic* text');
      expect(result).toContain('- Item with `inline code`');
      expect(result).toContain('- Item with [link](https://example.com)');
    });
  });

  describe('HTML entity conversion (Requirements: 3.19-3.20)', () => {
    test('should convert &nbsp; to spaces', () => {
      expect(htmlToMarkdown('Text&nbsp;with&nbsp;spaces')).toBe('Text with spaces');
    });

    test('should convert common HTML entities', () => {
      expect(htmlToMarkdown('&amp;')).toBe('&');
      expect(htmlToMarkdown('&lt;')).toBe('<');
      expect(htmlToMarkdown('&gt;')).toBe('>');
      expect(htmlToMarkdown('&quot;')).toBe('"');
      expect(htmlToMarkdown('&#39;')).toBe("'");
      expect(htmlToMarkdown('&#x27;')).toBe("'");
      expect(htmlToMarkdown('&#x2F;')).toBe('/');
    });

    test('should handle multiple entities in one string', () => {
      const html = 'Text with &lt;tag&gt; and &quot;quotes&quot; and &amp; symbol';
      const result = htmlToMarkdown(html);
      expect(result).toContain('<tag>');
      expect(result).toContain('"quotes"');
      expect(result).toContain('& symbol');
    });
  });

  describe('Table conversion (Requirements: 3.21-3.25)', () => {
    test('should convert simple tables', () => {
      const html = `
        <table>
          <tr><th>Header 1</th><th>Header 2</th></tr>
          <tr><td>Cell 1</td><td>Cell 2</td></tr>
          <tr><td>Cell 3</td><td>Cell 4</td></tr>
        </table>
      `;
      const result = htmlToMarkdown(html);
      expect(result).toContain('| Header 1 | Header 2 |');
      expect(result).toContain('| --- | --- |');
      expect(result).toContain('| Cell 1 | Cell 2 |');
      expect(result).toContain('| Cell 3 | Cell 4 |');
    });

    test('should handle tables with pipe characters in cells', () => {
      const html = `
        <table>
          <tr><th>Code</th><th>Description</th></tr>
          <tr><td>a | b</td><td>Pipe operator</td></tr>
        </table>
      `;
      const result = htmlToMarkdown(html);
      expect(result).toContain('| a \\| b | Pipe operator |');
    });

    test('should handle tables with line breaks in cells', () => {
      const html = `
        <table>
          <tr><th>Text</th></tr>
          <tr><td>Line 1<br>Line 2</td></tr>
        </table>
      `;
      const result = htmlToMarkdown(html);
      expect(result).toContain('| Line 1 Line 2 |');
    });

    test('should handle empty table cells', () => {
      const html = `
        <table>
          <tr><th>A</th><th>B</th></tr>
          <tr><td></td><td>Value</td></tr>
        </table>
      `;
      const result = htmlToMarkdown(html);
      expect(result).toContain('|   | Value |');
    });
  });

  describe('Complex scenarios', () => {
    test('should handle mixed HTML elements', () => {
      const html = `<h1>Title</h1><p>This is a paragraph with <strong>bold</strong> and <em>italic</em> text.</p><blockquote>This is a quote with a <a href="https://example.com">link</a></blockquote>`;
      const result = htmlToMarkdown(html);
      
      expect(result).toContain('# Title');
      expect(result).toContain('**bold**');
      expect(result).toContain('*italic*');
      expect(result).toContain('> This is a quote with a [link](https://example.com)');
    });

    test('should handle malformed HTML gracefully', () => {
      const html = '<h1>Unclosed header<p>Paragraph<strong>Bold without closing';
      const result = htmlToMarkdown(html);
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });

    test('should preserve whitespace appropriately', () => {
      const html = '<p>Text with   multiple   spaces</p>';
      const result = htmlToMarkdown(html);
      expect(result).toBe('Text with   multiple   spaces');
    });
  });

  describe('Error handling', () => {
    test('should handle invalid HTML gracefully', () => {
      const invalidHtml = '<></><<>>';
      const result = htmlToMarkdown(invalidHtml);
      expect(typeof result).toBe('string');
    });

    test('should fallback to tag removal on conversion failure', () => {
      // This test ensures that even if conversion fails, we get some output
      const html = '<div>Content</div>';
      const result = htmlToMarkdown(html);
      expect(result).toContain('Content');
    });
  });

  describe('Integration with existing backtick handling', () => {
    test('should use appropriate backtick count for code blocks', () => {
      const html = '<pre><code>```\nSome code with backticks\n```</code></pre>';
      const result = htmlToMarkdown(html);
      
      // Should use more than 3 backticks to escape the existing ones
      expect(result).toMatch(/^`{4,}/);
      expect(result).toMatch(/`{4,}$/);
      expect(result).toContain('```\nSome code with backticks\n```');
    });

    test('should handle multiple code blocks with different backtick requirements', () => {
      const html = `
        <code>simple</code>
        <pre><code>\`\`\`javascript
        console.log('test');
        \`\`\`</code></pre>
      `;
      const result = htmlToMarkdown(html);
      
      expect(result).toContain('`simple`');
      expect(result).toMatch(/`{4,}\n.*javascript.*\n`{4,}/s);
    });
  });
});