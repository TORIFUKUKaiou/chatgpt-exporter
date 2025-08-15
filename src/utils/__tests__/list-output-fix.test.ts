import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { extractAssistantMessage } from '../dom-parser';

describe('List Output Fix Tests', () => {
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

  it('should not output duplicate content for ul lists', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <ul data-start="100" data-end="200">
            <li data-start="100" data-end="120">First item</li>
            <li data-start="121" data-end="140">Second item</li>
            <li data-start="141" data-end="200">Third item</li>
          </ul>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should contain formatted list items
    expect(result).toContain('- First item');
    expect(result).toContain('- Second item');
    expect(result).toContain('- Third item');
    
    // Should NOT contain duplicate raw content
    const lines = result.split('\n').filter(line => line.trim());
    const firstItemOccurrences = lines.filter(line => line.includes('First item')).length;
    const secondItemOccurrences = lines.filter(line => line.includes('Second item')).length;
    const thirdItemOccurrences = lines.filter(line => line.includes('Third item')).length;
    
    expect(firstItemOccurrences).toBe(1);
    expect(secondItemOccurrences).toBe(1);
    expect(thirdItemOccurrences).toBe(1);
  });

  it('should not output duplicate content for ol lists', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <ol data-start="100" data-end="200">
            <li data-start="100" data-end="120">First step</li>
            <li data-start="121" data-end="140">Second step</li>
            <li data-start="141" data-end="200">Third step</li>
          </ol>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should contain formatted list items
    expect(result).toContain('1. First step');
    expect(result).toContain('2. Second step');
    expect(result).toContain('3. Third step');
    
    // Should NOT contain duplicate raw content
    const lines = result.split('\n').filter(line => line.trim());
    const firstStepOccurrences = lines.filter(line => line.includes('First step')).length;
    const secondStepOccurrences = lines.filter(line => line.includes('Second step')).length;
    const thirdStepOccurrences = lines.filter(line => line.includes('Third step')).length;
    
    expect(firstStepOccurrences).toBe(1);
    expect(secondStepOccurrences).toBe(1);
    expect(thirdStepOccurrences).toBe(1);
  });

  it('should handle mixed content without duplication', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <h3 data-start="1" data-end="20">List Example</h3>
          <ul data-start="21" data-end="80">
            <li data-start="21" data-end="40">Item A</li>
            <li data-start="41" data-end="80">Item B</li>
          </ul>
          <p data-start="81" data-end="100">After list paragraph</p>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should contain all content properly formatted
    expect(result).toContain('### List Example');
    expect(result).toContain('- Item A');
    expect(result).toContain('- Item B');
    expect(result).toContain('After list paragraph');
    
    // Should not have duplicates
    const lines = result.split('\n').filter(line => line.trim());
    const itemAOccurrences = lines.filter(line => line.includes('Item A')).length;
    const itemBOccurrences = lines.filter(line => line.includes('Item B')).length;
    
    expect(itemAOccurrences).toBe(1);
    expect(itemBOccurrences).toBe(1);
  });
});
