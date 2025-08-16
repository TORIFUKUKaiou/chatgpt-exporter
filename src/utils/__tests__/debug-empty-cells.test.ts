import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { extractAssistantMessage } from '../dom-parser';

describe('Debug Empty Cells', () => {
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

  it('should show empty cell handling', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <tr>
              <th>Name</th>
              <th>Value</th>
            </tr>
            <tr>
              <td>Item 1</td>
              <td></td>
            </tr>
            <tr>
              <td></td>
              <td>Value 2</td>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    console.log('Empty cells output:');
    console.log(JSON.stringify(result, null, 2));
    console.log('Raw output:');
    console.log(result);
    
    // Show each line
    const lines = result.split('\n');
    lines.forEach((line, index) => {
      console.log(`Line ${index}: "${line}"`);
    });
    
    expect(result).toContain('|');
  });
});