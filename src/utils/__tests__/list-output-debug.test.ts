import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { extractAssistantMessage } from '../dom-parser';

describe('List Output Debug Tests', () => {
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

  it('should show actual output for ul list', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <ul data-start="100" data-end="200">
            <li data-start="100" data-end="120">First item</li>
            <li data-start="121" data-end="140">Second item</li>
          </ul>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    console.log('=== UL OUTPUT ===');
    console.log(JSON.stringify(result, null, 2));
    console.log('=== UL LINES ===');
    result.split('\n').forEach((line, index) => {
      console.log(`${index}: "${line}"`);
    });
    
    expect(result).toBeTruthy();
  });

  it('should show actual output for ol list', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <ol data-start="100" data-end="200">
            <li data-start="100" data-end="120">First step</li>
            <li data-start="121" data-end="140">Second step</li>
          </ol>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    console.log('=== OL OUTPUT ===');
    console.log(JSON.stringify(result, null, 2));
    console.log('=== OL LINES ===');
    result.split('\n').forEach((line, index) => {
      console.log(`${index}: "${line}"`);
    });
    
    expect(result).toBeTruthy();
  });

  it('should show actual output for mixed content with both ul and li elements', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <ul data-start="100" data-end="200">
            <li data-start="100" data-end="120">First item</li>
            <li data-start="121" data-end="140">Second item</li>
          </ul>
          <li data-start="201" data-end="220">Standalone li element</li>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    console.log('=== MIXED OUTPUT ===');
    console.log(JSON.stringify(result, null, 2));
    console.log('=== MIXED LINES ===');
    result.split('\n').forEach((line, index) => {
      console.log(`${index}: "${line}"`);
    });
    
    expect(result).toBeTruthy();
  });
});
