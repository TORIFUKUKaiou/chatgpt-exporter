# Test Suite Documentation

## Overview

This directory contains comprehensive unit tests for the ChatGPT Export Extension utility functions. The test suite covers DOM parsing, export functionality, and storage operations with extensive edge case testing and error handling verification.

## Test Coverage

### Overall Coverage Statistics

- **Total Tests**: 103 tests across 3 test files
- **Test Files**: 3 passed (100%)
- **Overall Utils Coverage**: 93.63% statement coverage

### Individual Module Coverage

#### DOM Parser (`dom-parser.test.ts`)

- **Coverage**: 95.27% statements, 83.63% branches, 100% functions
- **Tests**: 31 tests
- **Focus Areas**:
  - User message extraction from `.whitespace-pre-wrap` elements
  - Assistant message extraction from `.markdown.prose p[data-start]` elements
  - Role and ID extraction from `data-message-author-role` attributes
  - Full conversation parsing with error handling
  - Page validation and conversation statistics
  - Edge cases and malformed DOM handling

#### Export Utilities (`export.test.ts`)

- **Coverage**: 86.81% statements, 86.15% branches, 88.88% functions
- **Tests**: 32 tests
- **Focus Areas**:
  - Backtick counting and escaping for Markdown safety
  - Markdown export with proper formatting and structure preservation
  - JSON export with metadata and timestamp handling
  - File download functionality with Chrome API integration
  - Utility functions for filename generation and MIME types
  - Error handling for invalid inputs and edge cases
  - Performance testing with large content

#### Storage Utilities (`storage.test.ts`)

- **Coverage**: 99.22% statements, 98.18% branches, 100% function coverage
- **Tests**: 40 tests
- **Focus Areas**:
  - Chrome storage API integration with proper error handling
  - Settings validation and sanitization
  - Storage event management and listener handling
  - Default value handling and fallback mechanisms
  - Integration testing for complete storage lifecycle
  - Error scenarios and API unavailability handling

## Test Categories

### 1. Unit Tests

- Individual function testing with isolated inputs
- Boundary condition testing
- Type safety and input validation
- Return value verification

### 2. Integration Tests

- Multi-function workflows
- Chrome API integration
- Storage lifecycle testing
- End-to-end data flow validation

### 3. Error Handling Tests

- Invalid input handling
- API failure scenarios
- Graceful degradation testing
- Error message validation

### 4. Edge Case Tests

- Empty/null/undefined inputs
- Malformed data structures
- Extreme values (large content, many backticks)
- Browser API unavailability

### 5. Performance Tests

- Large conversation processing
- Memory usage validation
- Processing time verification
- Scalability testing

## Test Infrastructure

### Framework

- **Vitest**: Modern testing framework with TypeScript support
- **jsdom**: DOM environment simulation for browser API testing
- **Coverage**: v8 coverage provider for accurate metrics

### Mocking Strategy

- Chrome extension APIs fully mocked
- DOM manipulation utilities
- File system operations
- Network requests (where applicable)

### Test Setup

- Global Chrome API mocks in `setup.ts`
- Consistent test environment reset
- Proper cleanup between tests
- Mock function verification

## Key Testing Patterns

### 1. DOM Testing

```typescript
// Create mock DOM elements for testing
function createMockElement(
  tagName: string,
  attributes: Record<string, string>,
  innerHTML = ''
): HTMLElement {
  const element = document.createElement(tagName);
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
  element.innerHTML = innerHTML;
  return element;
}
```

### 2. Chrome API Testing

```typescript
// Mock Chrome storage operations
global.chrome.storage.local.get = vi.fn().mockResolvedValue({
  exportSettings: mockSettings,
});
```

### 3. Error Testing

```typescript
// Test error scenarios with proper assertions
expect(() => exportToMarkdown([])).toThrow('No messages to export');
```

### 4. Async Testing

```typescript
// Proper async/await testing
const result = await ChromeStorageManager.loadSettings();
expect(result).toEqual(expectedSettings);
```

## Test Data Patterns

### Mock Conversation Data

```typescript
const mockMessages: ConversationMessage[] = [
  { role: 'user', content: 'Test user message' },
  { role: 'assistant', content: 'Test assistant response' },
];
```

### Mock DOM Structures

```typescript
// Realistic ChatGPT DOM structure simulation
document.body.innerHTML = `
  <div data-message-author-role="user" data-message-id="1">
    <div class="whitespace-pre-wrap">User message content</div>
  </div>
  <div data-message-author-role="assistant" data-message-id="2">
    <div class="markdown prose">
      <p data-start="0" data-end="20">Assistant response</p>
    </div>
  </div>
`;
```

## Running Tests

### Basic Test Execution

```bash
npm test                    # Run all tests once
npm run test:watch         # Run tests in watch mode
npm run test:coverage      # Run tests with coverage report
```

### Test Output

- All tests pass with comprehensive coverage
- Expected error logging in stderr (normal behavior for error testing)
- Performance metrics within acceptable ranges
- Coverage reports generated in HTML format

## Maintenance Guidelines

### Adding New Tests

1. Follow existing naming conventions
2. Include both positive and negative test cases
3. Add edge case testing for new functionality
4. Update coverage expectations if needed

### Test Organization

- Group related tests in describe blocks
- Use descriptive test names that explain the scenario
- Include setup and teardown as needed
- Mock external dependencies appropriately

### Coverage Goals

- Maintain >90% statement coverage for utility functions
- Ensure all error paths are tested
- Cover edge cases and boundary conditions
- Test both success and failure scenarios

## Dependencies

### Testing Framework

- `vitest`: ^1.0.0 - Modern test runner
- `@vitest/coverage-v8`: ^1.0.0 - Coverage reporting
- `jsdom`: ^23.0.0 - DOM environment simulation

### Type Support

- `@types/chrome`: ^0.0.268 - Chrome extension API types
- TypeScript integration for type-safe testing

## Conclusion

This comprehensive test suite ensures the reliability and robustness of the ChatGPT Export Extension's core functionality. With 103 tests covering all major use cases, edge conditions, and error scenarios, the codebase maintains high quality standards and provides confidence for future development and maintenance.

The test coverage metrics demonstrate thorough validation of the utility functions, with particular strength in storage operations (99.22% coverage) and DOM parsing (95.27% coverage). The testing infrastructure supports both development workflow and continuous integration requirements.
