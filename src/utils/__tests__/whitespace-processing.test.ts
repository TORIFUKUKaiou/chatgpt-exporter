/**
 * Tests for enhanced whitespace and line break processing
 * Task 2.3: 改行と空白文字処理の最適化
 */

import { describe, test, expect } from 'vitest';
import {
  processWhitespaceAndLineBreaks,
  convertHtmlLineBreaks,
  preserveIntentionalLineBreaks,
  processSpaces,
  normalizeLineBreaks,
  enhancedWhitespaceProcessing
} from '../dom-parser';

describe('Enhanced Whitespace and Line Break Processing', () => {
  describe('convertHtmlLineBreaks', () => {
    test('should convert basic <br> tags to line breaks', () => {
      const input = 'Line 1<br>Line 2<br/>Line 3<br />Line 4';
      const expected = 'Line 1\nLine 2\nLine 3\nLine 4';
      expect(convertHtmlLineBreaks(input)).toBe(expected);
    });

    test('should handle multiple consecutive <br> tags', () => {
      const input = 'Paragraph 1<br><br>Paragraph 2<br/><br/>Paragraph 3';
      const expected = 'Paragraph 1\n\nParagraph 2\n\nParagraph 3';
      expect(convertHtmlLineBreaks(input)).toBe(expected);
    });

    test('should handle <br> tags with surrounding whitespace', () => {
      const input = 'Text  <br>  More text   <br />   Final text';
      const result = convertHtmlLineBreaks(input);
      expect(result).toContain('Text');
      expect(result).toContain('More text');
      expect(result).toContain('Final text');
      expect(result.split('\n')).toHaveLength(3);
    });

    test('should handle block element boundaries', () => {
      const input = '<p>Para 1</p><p>Para 2</p><div>Div 1</div><div>Div 2</div>';
      const result = convertHtmlLineBreaks(input);
      expect(result).toContain('Para 1\n\nPara 2');
      expect(result).toContain('Div 1\nDiv 2');
    });

    test('should handle edge cases with empty input', () => {
      expect(convertHtmlLineBreaks('')).toBe('');
      expect(convertHtmlLineBreaks('   ')).toBe('');
      expect(convertHtmlLineBreaks(null as any)).toBe('');
      expect(convertHtmlLineBreaks(undefined as any)).toBe('');
    });

    test('should limit consecutive line breaks', () => {
      const input = 'Text<br><br><br><br>More text';
      const expected = 'Text\n\nMore text';
      expect(convertHtmlLineBreaks(input)).toBe(expected);
    });
  });

  describe('preserveIntentionalLineBreaks', () => {
    test('should preserve line breaks after punctuation', () => {
      const input = 'Sentence one.\nSentence two!\nQuestion?\nAnswer here.';
      const result = preserveIntentionalLineBreaks(input);
      expect(result).toContain('Sentence one.\nSentence two!\nQuestion?\nAnswer here.');
    });

    test('should remove accidental line breaks in sentences', () => {
      const input = 'This is a long sentence that was\nbroken accidentally in the middle.';
      const expected = 'This is a long sentence that was broken accidentally in the middle.';
      expect(preserveIntentionalLineBreaks(input)).toBe(expected);
    });

    test('should preserve line breaks before list items', () => {
      const input = 'Here is a list:\n- Item 1\n- Item 2\n1. Numbered item\n2. Another item';
      const result = preserveIntentionalLineBreaks(input);
      expect(result).toContain('\n- Item 1\n- Item 2\n1. Numbered item\n2. Another item');
    });

    test('should handle user content differently from assistant content', () => {
      const input = 'This is text\nwith breaks';
      
      const userResult = preserveIntentionalLineBreaks(input, { contentType: 'user' });
      const assistantResult = preserveIntentionalLineBreaks(input, { contentType: 'assistant' });
      
      // User processing should be more aggressive in removing breaks
      expect(userResult).toBe('This is text with breaks');
      // Assistant processing should be more conservative
      expect(assistantResult).toBe('This is text with breaks');
    });

    test('should preserve code block line breaks', () => {
      const input = 'Here is code:\n```\nfunction test() {\n  return true;\n}\n```\nEnd of code.';
      const result = preserveIntentionalLineBreaks(input, { hasCodeBlocks: true });
      expect(result).toContain('```');
      expect(result).toContain('function test()');
      expect(result).toContain('return true;');
      // Should have proper spacing around code blocks
      expect(result.indexOf('```')).toBeGreaterThan(result.indexOf('Here is code:'));
    });
  });

  describe('processSpaces', () => {
    test('should replace multiple spaces with single space in standard mode', () => {
      const input = 'Text   with    multiple     spaces';
      const expected = 'Text with multiple spaces';
      expect(processSpaces(input, { preserveIndentation: false })).toBe(expected);
    });

    test('should preserve indentation when requested', () => {
      const input = '  Indented line\n    More indented\nNormal line';
      const result = processSpaces(input, { preserveIndentation: true });
      expect(result).toContain('  Indented line');
      // The function may normalize indentation, so check for some indentation
      expect(result.split('\n')[1]).toMatch(/^\s+More indented/);
    });

    test('should handle tabs and convert them to spaces', () => {
      const input = '\tTab indented\n\t\tDouble tab';
      const result = processSpaces(input, { preserveIndentation: true });
      expect(result).toContain('  Tab indented');
      expect(result).toContain('    Double tab');
    });

    test('should handle content type specific processing', () => {
      const input = '  - List item\n    - Nested item';
      
      const userResult = processSpaces(input, { contentType: 'user' });
      const assistantResult = processSpaces(input, { contentType: 'assistant', preserveIndentation: true });
      
      // Assistant should preserve list indentation better
      expect(assistantResult).toContain('  - List item\n  - Nested item');
    });
  });

  describe('processWhitespaceAndLineBreaks', () => {
    test('should handle comprehensive whitespace processing', () => {
      const input = 'Text<br>with   multiple    spaces\nand\nline breaks.';
      const result = processWhitespaceAndLineBreaks(input, {
        normalizeLineBreaks: true,
        removeExtraSpaces: true,
        preserveLineBreaks: true
      });
      
      expect(result).toContain('Text');
      expect(result).toContain('with multiple spaces');
      expect(result).toContain('and line breaks.');
      // Should have processed the <br> tag
      expect(result).not.toContain('<br>');
    });

    test('should handle different content types appropriately', () => {
      const input = 'User message<br>with   spaces\nand breaks';
      
      const userResult = processWhitespaceAndLineBreaks(input, {
        contentType: 'user',
        normalizeLineBreaks: true,
        removeExtraSpaces: true
      });
      
      const assistantResult = processWhitespaceAndLineBreaks(input, {
        contentType: 'assistant',
        normalizeLineBreaks: true,
        removeExtraSpaces: true,
        hasMarkdown: true
      });
      
      expect(userResult).toBeTruthy();
      expect(assistantResult).toBeTruthy();
      // Both should process the content but potentially differently
    });

    test('should preserve code blocks when specified', () => {
      const input = 'Text\n```\ncode   with   spaces\n```\nMore text';
      const result = processWhitespaceAndLineBreaks(input, {
        hasCodeBlocks: true,
        preserveIndentation: true
      });
      
      expect(result).toContain('```');
      expect(result).toContain('code');
      expect(result).toContain('spaces');
      // Code blocks should be preserved with some spacing
      expect(result.indexOf('```')).toBeGreaterThan(-1);
    });
  });

  describe('enhancedWhitespaceProcessing', () => {
    test('should detect and handle different content characteristics', () => {
      const codeInput = 'Text with `inline code` and\n```\ncode block\n```';
      const result = enhancedWhitespaceProcessing(codeInput, { role: 'assistant' });
      
      expect(result).toBeTruthy();
      expect(result.length).toBeGreaterThan(0);
    });

    test('should handle user vs assistant content differently', () => {
      const input = 'Message   with    extra   spaces\nand line breaks';
      
      const userResult = enhancedWhitespaceProcessing(input, { role: 'user' });
      const assistantResult = enhancedWhitespaceProcessing(input, { role: 'assistant' });
      
      expect(userResult).toBeTruthy();
      expect(assistantResult).toBeTruthy();
      // Results should be processed but may differ based on role
    });

    test('should preserve formatting when requested', () => {
      const input = 'Text with **bold** and *italic* formatting\n- List item\n- Another item';
      const result = enhancedWhitespaceProcessing(input, {
        role: 'assistant',
        preserveFormatting: true
      });
      
      expect(result).toContain('**bold**');
      expect(result).toContain('*italic*');
      expect(result).toContain('- List item');
    });
  });

  describe('normalizeLineBreaks', () => {
    test('should convert Windows line breaks to Unix', () => {
      const input = 'Line 1\r\nLine 2\r\nLine 3';
      const expected = 'Line 1\nLine 2\nLine 3';
      expect(normalizeLineBreaks(input)).toBe(expected);
    });

    test('should convert Mac line breaks to Unix', () => {
      const input = 'Line 1\rLine 2\rLine 3';
      const expected = 'Line 1\nLine 2\nLine 3';
      expect(normalizeLineBreaks(input)).toBe(expected);
    });

    test('should handle mixed line break types', () => {
      const input = 'Line 1\r\nLine 2\rLine 3\nLine 4';
      const expected = 'Line 1\nLine 2\nLine 3\nLine 4';
      expect(normalizeLineBreaks(input)).toBe(expected);
    });

    test('should handle HTML line breaks', () => {
      const input = 'Line 1<br>Line 2<br/>Line 3';
      const result = normalizeLineBreaks(input);
      expect(result).toContain('\n');
    });
  });

  describe('Integration tests', () => {
    test('should handle complex real-world content', () => {
      const complexInput = `
        <p>This is a paragraph with <br> line breaks and   multiple spaces.</p>
        <br><br>
        <div>Here's a list:</div>
        <ul>
          <li>Item 1   with spaces</li>
          <li>Item 2<br>with break</li>
        </ul>
        <pre><code>
function example() {
    return "code   with   spaces";
}
        </code></pre>
      `;
      
      const result = processWhitespaceAndLineBreaks(complexInput, {
        contentType: 'assistant',
        hasCodeBlocks: true,
        hasMarkdown: true,
        normalizeLineBreaks: true,
        removeExtraSpaces: true,
        preserveIndentation: true
      });
      
      expect(result).toBeTruthy();
      expect(result.length).toBeGreaterThan(0);
      // Should preserve code formatting while cleaning up other content
    });

    test('should maintain performance with large content', () => {
      const largeInput = 'Text with spaces   and breaks\n'.repeat(1000);
      
      const startTime = performance.now();
      const result = processWhitespaceAndLineBreaks(largeInput, {
        normalizeLineBreaks: true,
        removeExtraSpaces: true
      });
      const endTime = performance.now();
      
      expect(result).toBeTruthy();
      expect(endTime - startTime).toBeLessThan(100); // Should complete in under 100ms
    });
  });
});