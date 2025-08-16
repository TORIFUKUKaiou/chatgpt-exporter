import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { extractAssistantMessage } from '../dom-parser';

describe('Debug Enhanced Table Output', () => {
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

  it('should show actual enhanced table output for debugging', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <tr>
              <td>Column 1</td>
              <td>Column 2</td>
            </tr>
            <tr>
              <td>Data 1</td>
              <td>Data 2</td>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    console.log('Enhanced table output:');
    console.log(JSON.stringify(result, null, 2));
    console.log('Raw output:');
    console.log(result);
    
    // Just check that it contains table structure
    expect(result).toContain('|');
  });

  it('should show pipe escaping behavior', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <tr>
              <th>Command</th>
              <th>Description</th>
            </tr>
            <tr>
              <td>grep "pattern" | sort</td>
              <td>Search & sort results</td>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    console.log('Pipe escaping output:');
    console.log(JSON.stringify(result, null, 2));
    console.log('Raw output:');
    console.log(result);
    
    // Just check that it contains table structure
    expect(result).toContain('|');
  });
});