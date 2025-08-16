/**
 * Test for fixing degration issue with <strong> tags containing data attributes
 * Issue: <strong data-start="1534" data-end="1566"> and </strong> should not appear in markdown output
 * This degration was introduced after commit 8e02628 when Task 3 was implemented
 */

import { describe, test, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { htmlToMarkdown } from '../dom-parser';

describe('Degration Fix: Strong Tags with Data Attributes', () => {
  beforeEach(() => {
    const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
    global.document = dom.window.document;
    global.window = dom.window as any;
    global.Element = dom.window.Element;
    global.HTMLElement = dom.window.HTMLElement;
    global.NodeList = dom.window.NodeList;
    global.CSS = {
      supports: () => true
    } as any;
    global.performance = {
      now: () => Date.now()
    } as any;
  });

  test('should NOT include strong tags with data attributes in markdown output', () => {
    const problematicInput = `
<h2 data-start="1449" data-end="1465">🔥最後に魂を揺さぶる一言</h2>

<blockquote data-start="1467" data-end="1509">

<p data-start="1469" data-end="1509">「紙に書いたか、魂に刻んだか。<br data-start="1484" data-end="1487">

その差は、次に書く者の一太刀となる。」</p>

</blockquote>

<p data-start="1511" data-end="1599">もしご希望であれば、**「読書メモのテンプレ」<strong data-start="1534" data-end="1566">をGoodNotes形式でご提供できます。<br data-start="1557" data-end="1560">

あるいは</strong>「Freeformでの章別スクショ構成法」**もお手伝い可能です。</p>
    `;

    const result = htmlToMarkdown(problematicInput, {
      chatgptContext: true,
      preserveCodeBlocks: true,
      useExistingBacktickHandling: true,
      enableTableConversion: true
    });

    console.log('=== DEGRATION TEST RESULT ===');
    console.log(result);
    console.log('=== END RESULT ===');

    // These should NOT appear in the output
    expect(result).not.toContain('<strong data-start="1534" data-end="1566">');
    expect(result).not.toContain('</strong>');
    expect(result).not.toContain('<strong');
    expect(result).not.toContain('data-start');
    expect(result).not.toContain('data-end');

    // These SHOULD appear in the output
    expect(result).toContain('## 🔥最後に魂を揺さぶる一言');
    expect(result).toContain('「紙に書いたか、魂に刻んだか。');
    expect(result).toContain('その差は、次に書く者の一太刀となる。」');
    expect(result).toContain('**「読書メモのテンプレ」');
    expect(result).toContain('をGoodNotes形式でご提供できます。');
    expect(result).toContain('あるいは');
    expect(result).toContain('「Freeformでの章別スクショ構成法」**');
  });

  test('should properly convert nested strong tags to markdown bold', () => {
    const nestedStrongInput = `
<p>もしご希望であれば、**「読書メモのテンプレ」<strong data-start="1534" data-end="1566">をGoodNotes形式でご提供できます。あるいは</strong>「Freeformでの章別スクショ構成法」**もお手伝い可能です。</p>
    `;

    const result = htmlToMarkdown(nestedStrongInput, {
      chatgptContext: true
    });

    console.log('=== NESTED STRONG TEST RESULT ===');
    console.log(result);
    console.log('=== END RESULT ===');

    // Should not contain HTML tags
    expect(result).not.toContain('<strong');
    expect(result).not.toContain('</strong>');
    expect(result).not.toContain('data-start');
    expect(result).not.toContain('data-end');

    // Should contain proper markdown formatting
    expect(result).toContain('**「読書メモのテンプレ」');
    expect(result).toContain('をGoodNotes形式でご提供できます。');
    expect(result).toContain('あるいは');
    expect(result).toContain('「Freeformでの章別スクショ構成法」**');
  });

  test('should handle simple strong tags correctly', () => {
    const simpleStrongInput = `<p>This is <strong>bold text</strong> in a paragraph.</p>`;
    
    const result = htmlToMarkdown(simpleStrongInput);

    expect(result).toBe('This is **bold text** in a paragraph.');
    expect(result).not.toContain('<strong>');
    expect(result).not.toContain('</strong>');
  });
});
