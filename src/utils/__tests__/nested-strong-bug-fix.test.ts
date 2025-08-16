/**
 * Test for fixing nested strong tags bug reported by user
 * Issue: <strong data-start="1270" data-end="1283"> appears in markdown output
 * Input HTML contains deeply nested strong tags that are not properly processed
 */

import { describe, test, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { htmlToMarkdown } from '../dom';

describe('Nested Strong Tags Bug Fix', () => {
  beforeEach(() => {
    const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
    global.document = dom.window.document;
    global.window = dom.window as any;
    global.Element = dom.window.Element;
    global.HTMLElement = dom.window.HTMLElement;
    global.NodeList = dom.window.NodeList;
    global.CSS = {
      supports: () => true,
    } as any;
    global.performance = {
      now: () => Date.now(),
    } as any;
  });

  test('should properly handle deeply nested strong tags with data attributes', () => {
    // This is the exact HTML input provided by the user
    const problematicInput = `
<h1 data-start="1207" data-end="1234">16KB制限を<strong data-start="1216" data-end="1222">確実</strong>に回避したい場合（推奨）</h1>
<p data-start="1236" data-end="1318"><strong data-start="1236" data-end="1310">ユーザーデータは"導入スクリプトだけ"<strong data-start="1257" data-end="1301">にして、アプリ一式は <strong data-start="1270" data-end="1283">S3の<code data-start="1275" data-end="1281">.tgz</code></strong> から取る形にする。置換コストは</strong>先頭の変数4つ</strong>だけ。サンプル↓</p>
    `;

    const result = htmlToMarkdown(problematicInput, {
      chatgptContext: true,
      preserveCodeBlocks: true,
      useExistingBacktickHandling: true,
      enableTableConversion: true,
    });

    console.log('=== NESTED STRONG BUG TEST RESULT ===');
    console.log(result);
    console.log('=== END RESULT ===');

    // These should NOT appear in the output (the bug we're fixing)
    expect(result).not.toContain('<strong data-start="1270" data-end="1283">');
    expect(result).not.toContain('</strong>');
    expect(result).not.toContain('<strong');
    expect(result).not.toContain('data-start');
    expect(result).not.toContain('data-end');

    // These SHOULD appear in the output (expected content)
    expect(result).toContain('# 16KB制限を**確実**に回避したい場合（推奨）');
    expect(result).toContain('**ユーザーデータは"導入スクリプトだけ"');
    expect(result).toContain('にして、アプリ一式は');
    expect(result).toContain('S3の`.tgz`');
    expect(result).toContain('から取る形にする。置換コストは');
    expect(result).toContain('先頭の変数4つ**');
    expect(result).toContain('だけ。サンプル↓');
  });

  test('should handle triple nested strong tags correctly', () => {
    const tripleNestedInput = `
<p><strong>Level 1 <strong>Level 2 <strong data-start="100" data-end="200">Level 3</strong> back to 2</strong> back to 1</strong></p>
    `;

    const result = htmlToMarkdown(tripleNestedInput);

    console.log('=== TRIPLE NESTED TEST RESULT ===');
    console.log(result);
    console.log('=== END RESULT ===');

    // Should not contain any HTML tags
    expect(result).not.toContain('<strong');
    expect(result).not.toContain('</strong>');
    expect(result).not.toContain('data-start');
    expect(result).not.toContain('data-end');

    // Should contain proper markdown formatting
    expect(result).toContain('**Level 1');
    expect(result).toContain('Level 2');
    expect(result).toContain('Level 3');
    expect(result).toContain('back to 2');
    expect(result).toContain('back to 1**');
  });

  test('should handle strong tags with mixed content and code elements', () => {
    const mixedContentInput = `
<p><strong data-start="100" data-end="200">Text with <code>code</code> inside</strong> normal text</p>
    `;

    const result = htmlToMarkdown(mixedContentInput);

    console.log('=== MIXED CONTENT TEST RESULT ===');
    console.log(result);
    console.log('=== END RESULT ===');

    // Should not contain HTML strong tags
    expect(result).not.toContain('<strong');
    expect(result).not.toContain('</strong>');
    expect(result).not.toContain('data-start');
    expect(result).not.toContain('data-end');

    // Should contain proper markdown formatting
    expect(result).toContain('**Text with `code` inside**');
    expect(result).toContain('normal text');
  });
});
