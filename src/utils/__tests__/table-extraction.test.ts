import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { extractAssistantMessage, extractAssistantMessageWithFallback } from '../dom-parser';

describe('Table and Heading Extraction Tests', () => {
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

  it('should extract h3 headings with data-start attribute', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <h3 data-start="173" data-end="192">📉 反応が伸びない原因：</h3>
          <p data-start="200" data-end="250">これは段落のテキストです。</p>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    expect(result).toContain('📉 反応が伸びない原因：');
    expect(result).toContain('これは段落のテキストです。');
  });

  it('should extract table content with data-start attributes', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <h3 data-start="173" data-end="192">📉 反応が伸びない原因：</h3>
          <div class="_tableContainer_1rjym_1">
            <div tabindex="-1" class="_tableWrapper_1rjym_13 group flex w-fit flex-col-reverse">
              <table data-start="603" data-end="851" class="w-fit min-w-(--thread-content-width)">
                <thead data-start="603" data-end="614">
                  <tr data-start="603" data-end="614">
                    <th data-start="603" data-end="608" data-col-size="sm">工夫</th>
                    <th data-start="608" data-end="614" data-col-size="sm">内容</th>
                  </tr>
                </thead>
                <tbody data-start="631" data-end="851">
                  <tr data-start="631" data-end="681">
                    <td data-start="631" data-end="638" data-col-size="sm">タイトル</td>
                    <td data-start="638" data-end="681" data-col-size="sm">問いかけ形式 or 体験共有形式に寄せる（例：「なぜ○○は僕たちを救うのか」）</td>
                  </tr>
                  <tr data-start="682" data-end="714">
                    <td data-start="682" data-end="688" data-col-size="sm">サムネ</td>
                    <td data-start="688" data-end="714" data-col-size="sm">猪木や馬場風の"熱"ビジュアルで一目惹かせる</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should extract heading
    expect(result).toContain('📉 反応が伸びない原因：');
    
    // Should extract table headers
    expect(result).toContain('工夫');
    expect(result).toContain('内容');
    
    // Should extract table content
    expect(result).toContain('タイトル');
    expect(result).toContain('問いかけ形式 or 体験共有形式に寄せる');
    expect(result).toContain('サムネ');
    expect(result).toContain('猪木や馬場風の"熱"ビジュアルで一目惹かせる');
  });

  it('should extract complex nested structures with data-start attributes', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <h1 data-start="1" data-end="20">メインタイトル</h1>
          <h2 data-start="21" data-end="40">サブタイトル</h2>
          <h3 data-start="41" data-end="60">小見出し</h3>
          <h4 data-start="61" data-end="80">詳細見出し</h4>
          <p data-start="81" data-end="120">通常の段落テキストです。</p>
          <ul data-start="121" data-end="200">
            <li data-start="121" data-end="140">リスト項目1</li>
            <li data-start="141" data-end="160">リスト項目2</li>
            <li data-start="161" data-end="200">リスト項目3</li>
          </ul>
          <ol data-start="201" data-end="280">
            <li data-start="201" data-end="220">番号付きリスト1</li>
            <li data-start="221" data-end="240">番号付きリスト2</li>
            <li data-start="241" data-end="280">番号付きリスト3</li>
          </ol>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should extract all heading levels
    expect(result).toContain('メインタイトル');
    expect(result).toContain('サブタイトル');
    expect(result).toContain('小見出し');
    expect(result).toContain('詳細見出し');
    
    // Should extract paragraph
    expect(result).toContain('通常の段落テキストです。');
    
    // Should extract list items
    expect(result).toContain('リスト項目1');
    expect(result).toContain('リスト項目2');
    expect(result).toContain('リスト項目3');
    
    // Should extract ordered list items
    expect(result).toContain('番号付きリスト1');
    expect(result).toContain('番号付きリスト2');
    expect(result).toContain('番号付きリスト3');
  });

  it('should handle fallback extraction for complex structures', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <div data-start="1" data-end="50">
            <span>ネストした構造のテキスト</span>
          </div>
          <section data-start="51" data-end="100">
            <article data-start="51" data-end="100">セクション内のテキスト</article>
          </section>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessageWithFallback(element);
    
    expect(result).toContain('ネストした構造のテキスト');
    expect(result).toContain('セクション内のテキスト');
  });
});
