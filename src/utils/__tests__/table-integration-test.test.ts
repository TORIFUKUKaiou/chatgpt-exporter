import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { extractAssistantMessage } from '../dom-parser';

describe('Table Integration with extractFromContentElements (Task 3.8)', () => {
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

  // Test integration with extractFromContentElements
  it('should properly integrate table conversion with extractFromContentElements', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <h2>Data Analysis Results</h2>
          <p>Here are the findings from our analysis:</p>
          <table>
            <tr>
              <th>Metric</th>
              <th>Value</th>
              <th>Change</th>
            </tr>
            <tr>
              <td>Users</td>
              <td>1,234</td>
              <td>+15%</td>
            </tr>
            <tr>
              <td>Revenue</td>
              <td>$45,678</td>
              <td>+8%</td>
            </tr>
          </table>
          <p>These results show positive growth across all metrics.</p>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should contain the heading
    expect(result).toContain('Data Analysis Results');
    
    // Should contain the paragraph before table
    expect(result).toContain('Here are the findings from our analysis:');
    
    // Should contain properly formatted table
    expect(result).toContain('| Metric | Value | Change |');
    expect(result).toContain('| --- | --- | --- |');
    expect(result).toContain('| Users | 1,234 | +15% |');
    expect(result).toContain('| Revenue | $45,678 | +8% |');
    
    // Should contain the paragraph after table
    expect(result).toContain('These results show positive growth across all metrics.');
  });

  // Test complex table with various HTML elements inside cells
  it('should handle complex table content with HTML elements in cells', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <tr>
              <th>Feature</th>
              <th>Status</th>
              <th>Details</th>
            </tr>
            <tr>
              <td><strong>Authentication</strong></td>
              <td><em>Complete</em></td>
              <td>Uses <code>JWT</code> tokens</td>
            </tr>
            <tr>
              <td><a href="#api">API</a></td>
              <td>In Progress</td>
              <td>REST endpoints<br/>with validation</td>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should handle HTML elements within table cells
    expect(result).toContain('| Feature | Status | Details |');
    expect(result).toContain('| --- | --- | --- |');
    
    // Should extract text content from HTML elements
    expect(result).toContain('Authentication'); // from <strong>
    expect(result).toContain('Complete'); // from <em>
    expect(result).toContain('JWT'); // from <code>
    expect(result).toContain('API'); // from <a>
    
    // Should handle line breaks in cells
    expect(result).toContain('REST endpoints with validation');
  });

  // Test table with special characters that need escaping
  it('should properly escape special characters in table cells', () => {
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
              <td>Search and sort | pipe usage</td>
            </tr>
            <tr>
              <td>echo "test | more"</td>
              <td>Display with | character</td>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should escape pipe characters in cell content
    expect(result).toContain('grep "pattern" \\| sort');
    expect(result).toContain('Search and sort \\| pipe usage');
    expect(result).toContain('echo "test \\| more"');
    expect(result).toContain('Display with \\| character');
  });

  // Test table with mixed content types and complex structure
  it('should handle tables with mixed content and maintain structure', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <h3>Project Status</h3>
          <table>
            <thead>
              <tr>
                <th>Component</th>
                <th>Progress</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Frontend</td>
                <td>90%</td>
                <td>Almost done<br>Need testing</td>
              </tr>
              <tr>
                <td>Backend</td>
                <td>75%</td>
                <td>API complete | DB pending</td>
              </tr>
              <tr>
                <td>Testing</td>
                <td>50%</td>
                <td>Unit tests | Integration tests</td>
              </tr>
            </tbody>
          </table>
          <ul>
            <li>Next milestone: Complete testing</li>
            <li>Target date: End of month</li>
          </ul>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should contain heading
    expect(result).toContain('Project Status');
    
    // Should contain properly formatted table with thead/tbody structure
    expect(result).toContain('| Component | Progress | Notes |');
    expect(result).toContain('| --- | --- | --- |');
    expect(result).toContain('| Frontend | 90% | Almost done Need testing |');
    expect(result).toContain('| Backend | 75% | API complete \\| DB pending |');
    expect(result).toContain('| Testing | 50% | Unit tests \\| Integration tests |');
    
    // Should contain list after table
    expect(result).toContain('Next milestone: Complete testing');
    expect(result).toContain('Target date: End of month');
  });

  // Test edge case: empty table
  it('should handle empty tables gracefully', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <p>Here's an empty table:</p>
          <table>
          </table>
          <p>Table was empty.</p>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should contain paragraphs but handle empty table gracefully
    expect(result).toContain("Here's an empty table:");
    expect(result).toContain('Table was empty.');
    
    // Should not crash or produce invalid markdown
    expect(result).toBeTruthy();
  });

  // Test edge case: table with only headers
  it('should handle table with only header row', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <tr>
              <th>Column 1</th>
              <th>Column 2</th>
              <th>Column 3</th>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should create proper table structure even with only headers
    expect(result).toContain('| Column 1 | Column 2 | Column 3 |');
    expect(result).toContain('| --- | --- | --- |');
  });
});