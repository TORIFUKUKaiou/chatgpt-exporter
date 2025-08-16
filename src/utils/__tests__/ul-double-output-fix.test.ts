import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { extractAssistantMessage } from '../dom-parser';

describe('UL Double Output Fix', () => {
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

  it('should not duplicate ul content when both ul and li have data-start attributes', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <ul data-start="293" data-end="387">
            <li data-start="293" data-end="310">
              <p data-start="295" data-end="310"><strong data-start="295" data-end="310">タイトルが明快・印象的</strong></p>
            </li>
            <li data-start="311" data-end="339">
              <p data-start="313" data-end="339"><strong data-start="313" data-end="339">テーマが"トレンド"や"技術者の共感"に直結</strong></p>
            </li>
            <li data-start="340" data-end="357">
              <p data-start="342" data-end="357"><strong data-start="342" data-end="357">内容の導入がキャッチー</strong></p>
            </li>
            <li data-start="358" data-end="387">
              <p data-start="360" data-end="387"><strong data-start="360" data-end="387">Qiitaらしい「実装＋感情」のバランスがある</strong></p>
            </li>
          </ul>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    console.log('=== FIXED OUTPUT ===');
    console.log(JSON.stringify(result, null, 2));
    console.log('=== FIXED LINES ===');
    result.split('\n').forEach((line, index) => {
      console.log(`${index}: "${line}"`);
    });
    
    // Should contain formatted list items only once (with markdown formatting)
    expect(result).toContain('- **タイトルが明快・印象的**');
    expect(result).toContain('- **テーマが"トレンド"や"技術者の共感"に直結**');
    expect(result).toContain('- **内容の導入がキャッチー**');
    expect(result).toContain('- **Qiitaらしい「実装＋感情」のバランスがある**');
    
    // Should NOT contain duplicate raw content
    const lines = result.split('\n').filter(line => line.trim());
    const titleOccurrences = lines.filter(line => line.includes('タイトルが明快・印象的')).length;
    const themeOccurrences = lines.filter(line => line.includes('テーマが"トレンド"や"技術者の共感"に直結')).length;
    const introOccurrences = lines.filter(line => line.includes('内容の導入がキャッチー')).length;
    const balanceOccurrences = lines.filter(line => line.includes('Qiitaらしい「実装＋感情」のバランスがある')).length;
    
    expect(titleOccurrences).toBe(1);
    expect(themeOccurrences).toBe(1);
    expect(introOccurrences).toBe(1);
    expect(balanceOccurrences).toBe(1);
    
    // Total lines should be 4 (one for each list item)
    expect(lines.length).toBe(4);
  });

  it('should handle standalone li elements that are not children of ul/ol', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <ul data-start="100" data-end="150">
            <li data-start="100" data-end="120">List item in UL</li>
            <li data-start="121" data-end="150">Another list item</li>
          </ul>
          <li data-start="200" data-end="220">Standalone li element</li>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    console.log('=== STANDALONE LI OUTPUT ===');
    console.log(JSON.stringify(result, null, 2));
    
    // Should contain formatted UL items
    expect(result).toContain('- List item in UL');
    expect(result).toContain('- Another list item');
    
    // Should also contain standalone li element (processed as regular element)
    expect(result).toContain('Standalone li element');
    
    // Should not have duplicates for UL items
    const lines = result.split('\n').filter(line => line.trim());
    const listItemOccurrences = lines.filter(line => line.includes('List item in UL')).length;
    const anotherItemOccurrences = lines.filter(line => line.includes('Another list item')).length;
    
    expect(listItemOccurrences).toBe(1);
    expect(anotherItemOccurrences).toBe(1);
  });
});
