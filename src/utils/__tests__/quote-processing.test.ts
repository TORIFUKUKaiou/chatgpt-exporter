/**
 * Test suite for quote processing functionality
 * Tests quote normalization, removal, and role-specific processing
 * Requirements: 2.4 - Quote processing improvement
 */

import { describe, test, expect } from 'vitest';
import {
  processQuotes,
  normalizeQuoteTypes,
  removeUnnecessarySurroundingQuotes,
  enhancedQuoteProcessing,
  enhancedTextCleanup,
} from '../dom';

// Quote Processing Tests - Requirements: 2.4
describe('Quote Processing Functions', () => {
  describe('normalizeQuoteTypes', () => {
    test('should normalize Unicode quotes to standard ASCII quotes', () => {
      const testCases = [
        // Single quotes
        { input: '\u2018Hello\u2019', expected: "'Hello'" },
        { input: '\u201AHello\u201B', expected: "'Hello'" },

        // Double quotes
        { input: '\u201CHello\u201D', expected: '"Hello"' },
        { input: '\u201EHello\u201F', expected: '"Hello"' },

        // Other quote-like characters
        { input: '\u2039Hello\u203A', expected: "'Hello'" },
        { input: '\u00ABHello\u00BB', expected: '"Hello"' },
      ];

      testCases.forEach(({ input, expected }) => {
        const result = normalizeQuoteTypes(input);
        expect(result).toBe(expected);
      });
    });

    test('should handle mixed quote types', () => {
      const input = '\u201CHello\u2019 and \u2018world\u201D';
      const expected = '"Hello\' and \'world"';
      const result = normalizeQuoteTypes(input);
      expect(result).toBe(expected);
    });

    test('should handle empty string', () => {
      const result = normalizeQuoteTypes('');
      expect(result).toBe('');
    });
  });

  describe('removeUnnecessarySurroundingQuotes', () => {
    describe('user content', () => {
      test('should remove unnecessary surrounding quotes from user messages', () => {
        const testCases = [
          { input: '"Hello world"', expected: 'Hello world' },
          { input: "'Simple message'", expected: 'Simple message' },
          {
            input: '"This is a longer message that should have quotes removed"',
            expected: 'This is a longer message that should have quotes removed',
          },
        ];

        testCases.forEach(({ input, expected }) => {
          const result = removeUnnecessarySurroundingQuotes(input, 'user');
          expect(result).toBe(expected);
        });
      });

      test('should preserve quotes when content contains same quote type', () => {
        const testCases = [
          { input: '"He said "hello" to me"', expected: '"He said "hello" to me"' },
          { input: "'It's a beautiful day'", expected: "'It's a beautiful day'" },
        ];

        testCases.forEach(({ input, expected }) => {
          const result = removeUnnecessarySurroundingQuotes(input, 'user');
          expect(result).toBe(expected);
        });
      });

      test('should preserve backticks around code-like content', () => {
        const testCases = [
          { input: '`console.log("hello")`', expected: '`console.log("hello")`' },
          {
            input: '`function test() { return true; }`',
            expected: '`function test() { return true; }`',
          },
          { input: '`const x = 5;`', expected: '`const x = 5;`' },
        ];

        testCases.forEach(({ input, expected }) => {
          const result = removeUnnecessarySurroundingQuotes(input, 'user');
          expect(result).toBe(expected);
        });
      });

      test('should preserve quotes around complete sentences', () => {
        const testCases = [
          { input: '"How are you today?"', expected: '"How are you today?"' }, // Short complete sentence
          {
            input: '"This is a complete sentence with proper punctuation."',
            expected: 'This is a complete sentence with proper punctuation.',
          }, // Long complete sentence
        ];

        testCases.forEach(({ input, expected }) => {
          const result = removeUnnecessarySurroundingQuotes(input, 'user');
          expect(result).toBe(expected);
        });
      });
    });

    describe('assistant content', () => {
      test('should be more conservative with assistant message quotes', () => {
        const testCases = [
          // Short content that might be intentional quotes
          { input: '"API Response"', expected: '"API Response"' },
          { input: '"Error: Not Found"', expected: '"Error: Not Found"' },

          // Longer content that's clearly unnecessary
          {
            input:
              '"This is a very long explanation that was unnecessarily wrapped in quotes for some reason and should be cleaned up"',
            expected:
              'This is a very long explanation that was unnecessarily wrapped in quotes for some reason and should be cleaned up',
          },
        ];

        testCases.forEach(({ input, expected }) => {
          const result = removeUnnecessarySurroundingQuotes(input, 'assistant');
          expect(result).toBe(expected);
        });
      });

      test('should preserve quotes around code-like content', () => {
        const testCases = [
          { input: '"<div>Hello</div>"', expected: '"<div>Hello</div>"' },
          { input: '"{key: value}"', expected: '"{key: value}"' },
          { input: '"function() { return true; }"', expected: '"function() { return true; }"' },
        ];

        testCases.forEach(({ input, expected }) => {
          const result = removeUnnecessarySurroundingQuotes(input, 'assistant');
          expect(result).toBe(expected);
        });
      });

      test('should preserve quotes around titles and citations', () => {
        const testCases = [
          { input: '"The Great Gatsby"', expected: '"The Great Gatsby"' },
          { input: '"Introduction to JavaScript"', expected: '"Introduction to JavaScript"' },
        ];

        testCases.forEach(({ input, expected }) => {
          const result = removeUnnecessarySurroundingQuotes(input, 'assistant');
          expect(result).toBe(expected);
        });
      });
    });

    describe('edge cases', () => {
      test('should handle empty or very short content', () => {
        const testCases = [
          { input: '""', expected: '""' },
          { input: '"a"', expected: 'a' }, // Single character should be removed for user
          { input: "''", expected: "''" },
          { input: '"`"', expected: '`' }, // Single backtick should be removed for user
        ];

        testCases.forEach(({ input, expected }) => {
          const result = removeUnnecessarySurroundingQuotes(input, 'user');
          expect(result).toBe(expected);
        });
      });

      test('should only remove one layer of quotes at a time', () => {
        const input = '""Hello world""';
        const result = removeUnnecessarySurroundingQuotes(input, 'user');
        // The function should detect that the outer quotes contain inner quotes and not remove them
        expect(result).toBe('""Hello world""');
      });

      test('should handle mismatched quotes', () => {
        const testCases = [
          { input: '"Hello world\'', expected: '"Hello world\'' },
          { input: '\'Hello world"', expected: '\'Hello world"' },
        ];

        testCases.forEach(({ input, expected }) => {
          const result = removeUnnecessarySurroundingQuotes(input, 'user');
          expect(result).toBe(expected);
        });
      });

      test('should handle whitespace around quotes', () => {
        const input = '  "Hello world"  ';
        const result = removeUnnecessarySurroundingQuotes(input, 'user');
        expect(result).toBe('Hello world');
      });
    });
  });

  describe('processQuotes', () => {
    test('should apply role-specific quote processing', () => {
      const testText = '"Hello world"';

      // User messages should have quotes removed by default
      const userResult = processQuotes(testText, { role: 'user' });
      expect(userResult).toBe('Hello world');

      // Assistant messages should preserve quotes by default
      const assistantResult = processQuotes(testText, { role: 'assistant' });
      expect(assistantResult).toBe('"Hello world"');
    });

    test('should normalize quote types before processing', () => {
      const testText = '\u201CHello world\u201D'; // Unicode quotes
      const result = processQuotes(testText, { role: 'user' });
      expect(result).toBe('Hello world');
    });

    test('should handle explicit options', () => {
      const testText = '"Hello world"';

      // Explicit removal for assistant
      const assistantResult = processQuotes(testText, {
        role: 'assistant',
        removeUnnecessaryQuotes: true,
      });
      expect(assistantResult).toBe('"Hello world"'); // Still conservative for assistant

      // Explicit preservation for user
      const userResult = processQuotes(testText, {
        role: 'user',
        removeUnnecessaryQuotes: false,
      });
      expect(userResult).toBe('"Hello world"');
    });

    test('should handle generic content', () => {
      const testText = '"Hello world"';
      const result = processQuotes(testText); // No role specified
      expect(result).toBe('"Hello world"'); // Conservative by default
    });
  });

  describe('enhancedQuoteProcessing', () => {
    test('should perform comprehensive quote processing', () => {
      const testText = '"This is a test message"';

      const userResult = enhancedQuoteProcessing(testText, {
        role: 'user',
        aggressiveRemoval: true,
      });
      expect(userResult).toBe('This is a test message');

      const assistantResult = enhancedQuoteProcessing(testText, {
        role: 'assistant',
        aggressiveRemoval: false,
      });
      expect(assistantResult).toBe('"This is a test message"');
    });

    test('should preserve code quotes when requested', () => {
      const testText = '`console.log("hello")`';

      const result = enhancedQuoteProcessing(testText, {
        role: 'user',
        preserveCodeQuotes: true,
      });
      expect(result).toBe('`console.log("hello")`');
    });

    test('should handle Unicode quotes with comprehensive processing', () => {
      const testText = '\u201CThis is a test message\u201D';

      const result = enhancedQuoteProcessing(testText, {
        role: 'user',
        aggressiveRemoval: true,
      });
      expect(result).toBe('This is a test message');
    });

    test('should analyze quote context', () => {
      const codeText = '`const x = "hello";`';
      const result = enhancedQuoteProcessing(codeText, {
        role: 'user',
        aggressiveRemoval: true,
        preserveCodeQuotes: true,
      });
      expect(result).toBe('`const x = "hello";`');
    });
  });

  describe('integration with text cleanup', () => {
    test('should work with enhancedTextCleanup', () => {
      // This test verifies that quote processing is properly integrated
      // into the main text cleanup flow
      const testText = '\u201CHello world\u201D';

      const userResult = enhancedTextCleanup(testText, { role: 'user' });
      expect(userResult).toBe('Hello world');

      const assistantResult = enhancedTextCleanup(testText, { role: 'assistant' });
      expect(assistantResult).toBe('"Hello world"');
    });
  });
});
