import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';

// Import the functions we need to test
// We'll need to access the internal functions, so let's test through the public interface
import { extractAssistantMessage } from '../dom-parser';

describe('Table Conversion Enhancement Tests (Task 3.8)', () => {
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

  // Requirement 3.21: Basic table conversion
  it('should convert basic HTML table to Markdown format', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <tr>
              <th>Header 1</th>
              <th>Header 2</th>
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
    
    // Should convert to proper Markdown table format
    expect(result).toContain('| Header 1 | Header 2 |');
    expect(result).toContain('| --- | --- |');
    expect(result).toContain('| Data 1 | Data 2 |');
  });

  // Requirement 3.22: Header detection and separator generation
  it('should detect th elements as headers and generate separator lines', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Age</th>
                <th>City</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>John</td>
                <td>25</td>
                <td>Tokyo</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should detect headers and generate proper separator
    expect(result).toContain('| Name | Age | City |');
    expect(result).toContain('| --- | --- | --- |');
    expect(result).toContain('| John | 25 | Tokyo |');
  });

  // Requirement 3.23: Data row formatting
  it('should format td elements as data rows properly', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <tr>
              <th>Product</th>
              <th>Price</th>
            </tr>
            <tr>
              <td>Apple</td>
              <td>$1.00</td>
            </tr>
            <tr>
              <td>Banana</td>
              <td>$0.50</td>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should format all data rows properly
    expect(result).toContain('| Product | Price |');
    expect(result).toContain('| --- | --- |');
    expect(result).toContain('| Apple | $1.00 |');
    expect(result).toContain('| Banana | $0.50 |');
  });

  // Requirement 3.24: Special character escaping
  it('should escape pipe characters and other special characters in table cells', () => {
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
            <tr>
              <td>echo "hello | world"</td>
              <td>Print with | character</td>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should escape pipe characters in cell content
    expect(result).toContain('| Command | Description |');
    expect(result).toContain('| --- | --- |');
    expect(result).toContain('grep "pattern" \\| sort');
    expect(result).toContain('Search & sort results');
    expect(result).toContain('echo "hello \\| world"');
    expect(result).toContain('Print with \\| character');
  });

  // Requirement 3.25: Newline handling in table cells
  it('should convert newlines in table cells to spaces or alternative characters', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <tr>
              <th>Item</th>
              <th>Description</th>
            </tr>
            <tr>
              <td>Multi-line<br>content</td>
              <td>This has<br/>line breaks<br>in it</td>
            </tr>
            <tr>
              <td>Another
              item</td>
              <td>With
              newlines</td>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should convert line breaks to spaces in table cells
    expect(result).toContain('| Item | Description |');
    expect(result).toContain('| --- | --- |');
    expect(result).toContain('Multi-line content');
    expect(result).toContain('This has line breaks in it');
    expect(result).toContain('Another item');
    expect(result).toContain('With newlines');
    
    // Should not contain actual newlines within table cells
    const tableLines = result.split('\n').filter(line => line.includes('|') && !line.includes('---'));
    tableLines.forEach(line => {
      // Each table row should be on a single line
      expect(line.split('|').length).toBeGreaterThan(2); // Should have proper cell structure
    });
  });

  // Complex table with mixed content
  it('should handle complex tables with mixed content types', () => {
    const html = `
      <div data-message-author-role="assistant">
        <div class="markdown prose">
          <table>
            <tr>
              <th>Feature</th>
              <th>Status</th>
              <th>Notes</th>
            </tr>
            <tr>
              <td><strong>Authentication</strong></td>
              <td>✅ Complete</td>
              <td>Uses OAuth 2.0 | JWT tokens</td>
            </tr>
            <tr>
              <td><em>Database</em></td>
              <td>🚧 In Progress</td>
              <td>PostgreSQL<br>with migrations</td>
            </tr>
            <tr>
              <td><code>API</code></td>
              <td>❌ Not Started</td>
              <td>REST & GraphQL
              endpoints</td>
            </tr>
          </table>
        </div>
      </div>
    `;
    
    document.body.innerHTML = html;
    const element = document.querySelector('[data-message-author-role="assistant"]') as HTMLElement;
    
    const result = extractAssistantMessage(element);
    
    // Should handle HTML elements within table cells
    expect(result).toContain('| Feature | Status | Notes |');
    expect(result).toContain('| --- | --- | --- |');
    
    // Should preserve text content while handling HTML elements
    expect(result).toContain('Authentication'); // from <strong>
    expect(result).toContain('Database'); // from <em>
    expect(result).toContain('API'); // from <code>
    
    // Should escape pipe characters
    expect(result).toContain('OAuth 2.0 \\| JWT tokens');
    
    // Should handle line breaks
    expect(result).toContain('PostgreSQL with migrations');
    expect(result).toContain('REST & GraphQL endpoints');
  });

  // Edge case: Table without headers
  it('should handle tables without explicit th elements', () => {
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
    
    // Should treat first row as header when no th elements exist
    expect(result).toContain('| Column 1 | Column 2 |');
    expect(result).toContain('| --- | --- |');
    expect(result).toContain('| Data 1 | Data 2 |');
  });

  // Edge case: Empty table cells
  it('should handle empty table cells properly', () => {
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
    
    // Should handle empty cells with at least a space
    expect(result).toContain('| Name | Value |');
    expect(result).toContain('| --- | --- |');
    expect(result).toContain('| Item 1 |   |'); // Empty cell should have space
    expect(result).toContain('|   | Value 2 |'); // Empty cell should have space
  });
});