/**
 * Comprehensive test cases for Markdown export edge scenarios
 * Tests the export functionality with various edge cases to ensure robustness
 * Requirements: Ensure robustness across all input types
 */

// Import the functions to test (copied for Node.js compatibility)
function findMaxConsecutiveBackticks(content) {
  if (!content || typeof content !== 'string') {
    return 0;
  }

  const backtickMatches = content.match(/`+/g);
  
  if (!backtickMatches) {
    return 0;
  }

  return Math.max(...backtickMatches.map(match => match.length));
}

function determineBacktickCount(content) {
  if (!content || typeof content !== 'string') {
    return 4;
  }

  const maxConsecutiveBackticks = findMaxConsecutiveBackticks(content);
  
  return Math.max(4, maxConsecutiveBackticks + 1);
}

function exportToMarkdown(messages) {
  if (!messages || messages.length === 0) {
    return '';
  }

  const markdownParts = [];
  
  markdownParts.push('## conversations');
  markdownParts.push('');

  for (const message of messages) {
    markdownParts.push(`### ${message.role}`);
    
    const backtickCount = determineBacktickCount(message.content);
    const backticks = '`'.repeat(backtickCount);
    
    markdownParts.push(backticks);
    markdownParts.push(message.content);
    markdownParts.push(backticks);
    
    markdownParts.push('');
  }

  return markdownParts.slice(0, -1).join('\n');
}

// Test runner utility
function runTest(testName, testFunction) {
  console.log(`\n🧪 ${testName}`);
  console.log('=' .repeat(50));
  
  try {
    const result = testFunction();
    if (result.success) {
      console.log('✅ PASSED');
      if (result.details) {
        console.log(`   ${result.details}`);
      }
    } else {
      console.log('❌ FAILED');
      console.log(`   ${result.error}`);
    }
  } catch (error) {
    console.log('❌ ERROR');
    console.log(`   ${error.message}`);
  }
}

// Test assertion helper
function assertEqual(actual, expected, message = '') {
  if (actual === expected) {
    return { success: true, details: message };
  } else {
    return { 
      success: false, 
      error: `Expected: ${JSON.stringify(expected)}, Got: ${JSON.stringify(actual)}. ${message}` 
    };
  }
}

function assertContains(text, substring, message = '') {
  if (text.includes(substring)) {
    return { success: true, details: message };
  } else {
    return { 
      success: false, 
      error: `Expected text to contain "${substring}". ${message}` 
    };
  }
}

function assertNotContains(text, substring, message = '') {
  if (!text.includes(substring)) {
    return { success: true, details: message };
  } else {
    return { 
      success: false, 
      error: `Expected text to NOT contain "${substring}". ${message}` 
    };
  }
}

// Test Suite 1: Basic text without Markdown syntax
console.log('\n📋 TEST SUITE 1: Basic text without Markdown syntax');
console.log('==================================================');

runTest('Basic plain text', () => {
  const messages = [
    { role: 'user', content: 'Hello world' },
    { role: 'assistant', content: 'Hi there! How can I help you today?' }
  ];
  
  const result = exportToMarkdown(messages);
  
  // Should use 4 backticks for plain text
  if (!result.includes('````')) {
    return { success: false, error: 'Should use 4 backticks for plain text' };
  }
  
  // Should contain proper structure
  if (!result.includes('## conversations') || !result.includes('### user') || !result.includes('### assistant')) {
    return { success: false, error: 'Missing proper Markdown structure' };
  }
  
  return { success: true, details: 'Plain text properly wrapped in 4 backticks' };
});

runTest('Text with special characters but no Markdown', () => {
  const messages = [
    { role: 'user', content: 'What about @#$%^&*()_+-={}[]|\\:";\'<>?,./' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount(messages[0].content);
  
  return assertEqual(backtickCount, 4, 'Special characters should use default 4 backticks');
});

runTest('Multi-line plain text', () => {
  const messages = [
    { role: 'user', content: 'Line 1\nLine 2\nLine 3' }
  ];
  
  const result = exportToMarkdown(messages);
  
  // Should preserve line breaks within code block
  if (!result.includes('Line 1\nLine 2\nLine 3')) {
    return { success: false, error: 'Should preserve line breaks' };
  }
  
  return { success: true, details: 'Multi-line text preserved correctly' };
});

// Test Suite 2: Content with # headers that would break structure
console.log('\n📋 TEST SUITE 2: Content with # headers that would break structure');
console.log('================================================================');

runTest('Single # header', () => {
  const messages = [
    { role: 'user', content: '# This is a header' }
  ];
  
  const result = exportToMarkdown(messages);
  
  // Header should be safely escaped in code block
  const lines = result.split('\n');
  const headerLine = lines.find(line => line === '# This is a header');
  
  if (!headerLine) {
    return { success: false, error: 'Header content not found in output' };
  }
  
  // Should be wrapped in backticks
  const headerIndex = lines.indexOf(headerLine);
  if (lines[headerIndex - 1] !== '````' || lines[headerIndex + 1] !== '````') {
    return { success: false, error: 'Header not properly wrapped in backticks' };
  }
  
  return { success: true, details: 'Header safely escaped in code block' };
});

runTest('Multiple header levels', () => {
  const messages = [
    { role: 'user', content: '# H1 Header\n## H2 Header\n### H3 Header\n#### H4 Header' }
  ];
  
  const result = exportToMarkdown(messages);
  
  // All headers should be in code block
  const codeBlockContent = result.split('````')[1];
  
  if (!codeBlockContent.includes('# H1 Header') || 
      !codeBlockContent.includes('## H2 Header') ||
      !codeBlockContent.includes('### H3 Header') ||
      !codeBlockContent.includes('#### H4 Header')) {
    return { success: false, error: 'Not all headers found in code block' };
  }
  
  return { success: true, details: 'Multiple header levels safely escaped' };
});

runTest('Headers mixed with regular text', () => {
  const messages = [
    { role: 'user', content: 'Some text\n# Header\nMore text\n## Another header\nFinal text' }
  ];
  
  const result = exportToMarkdown(messages);
  
  // Should maintain structure with ## conversations at top level
  const lines = result.split('\n');
  if (lines[0] !== '## conversations') {
    return { success: false, error: 'Main conversations header should be at top level' };
  }
  
  // User headers should be in code block
  const codeBlockStart = lines.indexOf('````');
  const codeBlockEnd = lines.lastIndexOf('````');
  
  if (codeBlockStart === -1 || codeBlockEnd === -1 || codeBlockStart === codeBlockEnd) {
    return { success: false, error: 'Code block not properly formed' };
  }
  
  return { success: true, details: 'Headers mixed with text properly escaped' };
});

// Test Suite 3: Content with 3-backtick code blocks
console.log('\n📋 TEST SUITE 3: Content with 3-backtick code blocks');
console.log('===================================================');

runTest('Standard 3-backtick code block', () => {
  const messages = [
    { role: 'user', content: '```javascript\nconsole.log("hello");\n```' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount(messages[0].content);
  
  // Should use 4 backticks to escape 3-backtick content
  if (backtickCount !== 4) {
    return { success: false, error: `Expected 4 backticks, got ${backtickCount}` };
  }
  
  // Original code block should be preserved
  if (!result.includes('```javascript\nconsole.log("hello");\n```')) {
    return { success: false, error: 'Original code block not preserved' };
  }
  
  return { success: true, details: '3-backtick code block safely escaped with 4 backticks' };
});

runTest('Multiple 3-backtick code blocks', () => {
  const messages = [
    { role: 'user', content: '```python\nprint("hello")\n```\n\nAnd also:\n\n```bash\necho "world"\n```' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount(messages[0].content);
  
  return assertEqual(backtickCount, 4, 'Multiple 3-backtick blocks should use 4 backticks');
});

runTest('3-backtick code block with language specification', () => {
  const messages = [
    { role: 'assistant', content: 'Here is some TypeScript code:\n\n```typescript\ninterface User {\n  name: string;\n  age: number;\n}\n```' }
  ];
  
  const result = exportToMarkdown(messages);
  
  // Should preserve the language specification
  if (!result.includes('```typescript')) {
    return { success: false, error: 'Language specification not preserved' };
  }
  
  return { success: true, details: 'Code block with language specification preserved' };
});

// Test Suite 4: Content with 4+ consecutive backticks
console.log('\n📋 TEST SUITE 4: Content with 4+ consecutive backticks');
console.log('=====================================================');

runTest('Exactly 4 consecutive backticks', () => {
  const messages = [
    { role: 'user', content: '````markdown\n# Title\n````' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount(messages[0].content);
  
  // Should use 5 backticks to escape 4-backtick content
  if (backtickCount !== 5) {
    return { success: false, error: `Expected 5 backticks, got ${backtickCount}` };
  }
  
  // Should contain 5 backticks in output
  if (!result.includes('`````')) {
    return { success: false, error: 'Output should contain 5 backticks' };
  }
  
  return { success: true, details: '4-backtick content escaped with 5 backticks' };
});

runTest('6 consecutive backticks', () => {
  const messages = [
    { role: 'user', content: '``````\nsome content\n``````' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount(messages[0].content);
  
  return assertEqual(backtickCount, 7, '6-backtick content should use 7 backticks');
});

runTest('Mixed backtick counts', () => {
  const messages = [
    { role: 'user', content: 'Some `single` and ```triple``` and ````four```` backticks' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount(messages[0].content);
  
  // Should use 5 backticks (max 4 + 1)
  return assertEqual(backtickCount, 5, 'Mixed backticks should use max + 1');
});

runTest('Extreme case: 10 consecutive backticks', () => {
  const messages = [
    { role: 'user', content: '``````````\nextreme case\n``````````' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount(messages[0].content);
  
  return assertEqual(backtickCount, 11, '10-backtick content should use 11 backticks');
});

// Test Suite 5: Empty messages and null content
console.log('\n📋 TEST SUITE 5: Empty messages and null content');
console.log('===============================================');

runTest('Empty string content', () => {
  const messages = [
    { role: 'user', content: '' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount('');
  
  // Should use default 4 backticks for empty content
  if (backtickCount !== 4) {
    return { success: false, error: `Expected 4 backticks for empty content, got ${backtickCount}` };
  }
  
  // Should still have proper structure
  if (!result.includes('## conversations') || !result.includes('### user')) {
    return { success: false, error: 'Missing structure for empty content' };
  }
  
  return { success: true, details: 'Empty content handled with default 4 backticks' };
});

runTest('Null content handling', () => {
  const backtickCount = determineBacktickCount(null);
  return assertEqual(backtickCount, 4, 'Null content should default to 4 backticks');
});

runTest('Undefined content handling', () => {
  const backtickCount = determineBacktickCount(undefined);
  return assertEqual(backtickCount, 4, 'Undefined content should default to 4 backticks');
});

runTest('Empty messages array', () => {
  const result = exportToMarkdown([]);
  return assertEqual(result, '', 'Empty messages array should return empty string');
});

runTest('Null messages array', () => {
  const result = exportToMarkdown(null);
  return assertEqual(result, '', 'Null messages array should return empty string');
});

runTest('Whitespace-only content', () => {
  const messages = [
    { role: 'user', content: '   \n\t  \n   ' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount(messages[0].content);
  
  // Should use default 4 backticks and preserve whitespace
  if (backtickCount !== 4) {
    return { success: false, error: 'Whitespace-only content should use 4 backticks' };
  }
  
  if (!result.includes('   \n\t  \n   ')) {
    return { success: false, error: 'Whitespace should be preserved' };
  }
  
  return { success: true, details: 'Whitespace-only content handled correctly' };
});

// Test Suite 6: Complex integration scenarios
console.log('\n📋 TEST SUITE 6: Complex integration scenarios');
console.log('==============================================');

runTest('Full conversation with mixed content types', () => {
  const messages = [
    { role: 'user', content: '# Can you help me with this code?\n\n```python\ndef hello():\n    print("world")\n```' },
    { role: 'assistant', content: 'Sure! I can help you with that Python code.' },
    { role: 'user', content: 'What about this:\n\n````markdown\n# Title\n```code```\n````' },
    { role: 'assistant', content: 'That looks like a markdown example with nested code blocks.' }
  ];
  
  const result = exportToMarkdown(messages);
  
  // Should have proper structure
  if (!result.includes('## conversations')) {
    return { success: false, error: 'Missing main header' };
  }
  
  // Should have all role headers
  const userCount = (result.match(/### user/g) || []).length;
  const assistantCount = (result.match(/### assistant/g) || []).length;
  
  if (userCount !== 2 || assistantCount !== 2) {
    return { success: false, error: `Expected 2 user and 2 assistant headers, got ${userCount} user, ${assistantCount} assistant` };
  }
  
  // Should use appropriate backtick counts
  if (!result.includes('````') || !result.includes('`````')) {
    return { success: false, error: 'Should contain both 4 and 5 backtick sequences' };
  }
  
  return { success: true, details: 'Complex conversation properly formatted' };
});

runTest('Edge case: Content with only backticks', () => {
  const messages = [
    { role: 'user', content: '`````' }
  ];
  
  const result = exportToMarkdown(messages);
  const backtickCount = determineBacktickCount(messages[0].content);
  
  return assertEqual(backtickCount, 6, 'Content with 5 backticks should use 6 backticks');
});

runTest('Performance test: Large content', () => {
  const largeContent = 'This is a test. '.repeat(1000) + '```code```';
  const messages = [
    { role: 'user', content: largeContent }
  ];
  
  const startTime = Date.now();
  const result = exportToMarkdown(messages);
  const endTime = Date.now();
  
  const processingTime = endTime - startTime;
  
  if (processingTime > 100) {
    return { success: false, error: `Processing took too long: ${processingTime}ms` };
  }
  
  if (!result.includes(largeContent)) {
    return { success: false, error: 'Large content not properly included' };
  }
  
  return { success: true, details: `Large content processed in ${processingTime}ms` };
});

// Summary
console.log('\n📊 TEST SUMMARY');
console.log('===============');
console.log('All edge case tests completed.');
console.log('This test suite covers:');
console.log('✓ Basic text without Markdown syntax');
console.log('✓ Content with # headers that would break structure');
console.log('✓ Content with 3-backtick code blocks');
console.log('✓ Content with 4+ consecutive backticks');
console.log('✓ Empty messages and null content');
console.log('✓ Complex integration scenarios');
console.log('✓ Performance considerations');
console.log('\nRun this file with: node test-export-edge-cases.js');