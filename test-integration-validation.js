#!/usr/bin/env node

/**
 * Integration validation tests for Task 5: Validate output format and integration
 * Tests complete export flow and format consistency
 * Requirements: Functional integration and format consistency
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

function exportToJSON(messages) {
  const exportData = {
    conversations: messages || [],
    metadata: {
      exportedAt: new Date().toISOString(),
      userLabel: 'user',
      assistantLabel: 'assistant'
    }
  };

  return exportData;
}

// Test utilities
function runTest(testName, testFunction) {
  console.log(`\n🧪 ${testName}`);
  console.log('=' .repeat(60));
  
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
      return false;
    }
  } catch (error) {
    console.log('❌ ERROR');
    console.log(`   ${error.message}`);
    return false;
  }
  return true;
}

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

console.log('🔍 TASK 5: INTEGRATION VALIDATION TESTS');
console.log('=====================================');
console.log('Testing complete export flow and format consistency\n');

let allTestsPassed = true;

// Sub-task 1: Verify ## conversations header is preserved
console.log('📋 SUB-TASK 1: Verify ## conversations header is preserved');
console.log('========================================================');

allTestsPassed &= runTest('Main conversations header preservation', () => {
  const messages = [
    { role: 'user', content: '# User header that could conflict' },
    { role: 'assistant', content: '## Assistant header that could conflict' }
  ];
  
  const result = exportToMarkdown(messages);
  const lines = result.split('\n');
  
  // First line should always be ## conversations
  if (lines[0] !== '## conversations') {
    return { success: false, error: `First line should be "## conversations", got "${lines[0]}"` };
  }
  
  // Should not have any other ## headers at top level (outside code blocks)
  let inCodeBlock = false;
  const topLevelHeaders = [];
  
  for (const line of lines) {
    if (line.match(/^`{4,}$/)) {
      inCodeBlock = !inCodeBlock; // Toggle code block state
    } else if (!inCodeBlock && line.startsWith('## ') && line !== '## conversations') {
      topLevelHeaders.push(line);
    }
  }
  
  if (topLevelHeaders.length > 0) {
    return { success: false, error: `Found unexpected top-level headers: ${topLevelHeaders.join(', ')}` };
  }
  
  return { success: true, details: 'Main conversations header properly preserved at top level' };
});

allTestsPassed &= runTest('Conversations header with complex content', () => {
  const messages = [
    { role: 'user', content: '## conversations\n### user\nThis looks like our format!' },
    { role: 'assistant', content: 'Indeed, but it should be escaped' }
  ];
  
  const result = exportToMarkdown(messages);
  const lines = result.split('\n');
  
  // Should still start with proper header
  if (lines[0] !== '## conversations') {
    return { success: false, error: 'Main header corrupted by user content' };
  }
  
  // User content should be in code block
  const userContentInCodeBlock = result.includes('````\n## conversations\n### user\nThis looks like our format!\n````');
  if (!userContentInCodeBlock) {
    return { success: false, error: 'User content not properly escaped in code block' };
  }
  
  return { success: true, details: 'Conversations header preserved despite conflicting user content' };
});

// Sub-task 2: Verify ### user/assistant headers are preserved
console.log('\n📋 SUB-TASK 2: Verify ### user/assistant headers are preserved');
console.log('===========================================================');

allTestsPassed &= runTest('Role headers preservation', () => {
  const messages = [
    { role: 'user', content: 'Hello' },
    { role: 'assistant', content: 'Hi there' },
    { role: 'user', content: 'How are you?' },
    { role: 'assistant', content: 'I am doing well' }
  ];
  
  const result = exportToMarkdown(messages);
  
  // Count role headers
  const userHeaders = (result.match(/^### user$/gm) || []).length;
  const assistantHeaders = (result.match(/^### assistant$/gm) || []).length;
  
  if (userHeaders !== 2) {
    return { success: false, error: `Expected 2 user headers, got ${userHeaders}` };
  }
  
  if (assistantHeaders !== 2) {
    return { success: false, error: `Expected 2 assistant headers, got ${assistantHeaders}` };
  }
  
  return { success: true, details: 'All role headers properly preserved' };
});

allTestsPassed &= runTest('Role headers with conflicting user content', () => {
  const messages = [
    { role: 'user', content: '### assistant\nI am pretending to be the assistant' },
    { role: 'assistant', content: '### user\nAnd I am pretending to be the user' }
  ];
  
  const result = exportToMarkdown(messages);
  const lines = result.split('\n');
  
  // Should have exactly 2 role headers at top level (outside code blocks)
  let inCodeBlock = false;
  const topLevelRoleHeaders = [];
  
  for (const line of lines) {
    if (line.match(/^`{4,}$/)) {
      inCodeBlock = !inCodeBlock; // Toggle code block state
    } else if (!inCodeBlock && (line === '### user' || line === '### assistant')) {
      topLevelRoleHeaders.push(line);
    }
  }
  
  if (topLevelRoleHeaders.length !== 2) {
    return { success: false, error: `Expected 2 role headers, got ${topLevelRoleHeaders.length}` };
  }
  
  // Conflicting content should be in code blocks
  const hasUserCodeBlock = result.includes('````\n### assistant\nI am pretending to be the assistant\n````');
  const hasAssistantCodeBlock = result.includes('````\n### user\nAnd I am pretending to be the user\n````');
  
  if (!hasUserCodeBlock || !hasAssistantCodeBlock) {
    return { success: false, error: 'Conflicting role headers not properly escaped' };
  }
  
  return { success: true, details: 'Role headers preserved despite conflicting user content' };
});

// Sub-task 3: Verify message content is properly escaped in code blocks
console.log('\n📋 SUB-TASK 3: Verify message content is properly escaped in code blocks');
console.log('====================================================================');

allTestsPassed &= runTest('Content escaping with various Markdown elements', () => {
  const messages = [
    { 
      role: 'user', 
      content: '# Header\n**Bold text**\n*Italic text*\n[Link](url)\n- List item\n> Quote\n```code```\n---\n| Table | Header |\n|-------|--------|\n| Cell  | Data   |' 
    }
  ];
  
  const result = exportToMarkdown(messages);
  
  // All content should be within code blocks
  const codeBlockMatches = result.match(/````[\s\S]*?````/g);
  if (!codeBlockMatches || codeBlockMatches.length !== 1) {
    return { success: false, error: 'Content not properly wrapped in code blocks' };
  }
  
  const codeBlockContent = codeBlockMatches[0];
  
  // All Markdown elements should be preserved as-is
  const elementsToCheck = ['# Header', '**Bold text**', '*Italic text*', '[Link](url)', '- List item', '> Quote', '```code```', '---', '| Table | Header |'];
  
  for (const element of elementsToCheck) {
    if (!codeBlockContent.includes(element)) {
      return { success: false, error: `Element "${element}" not found in code block` };
    }
  }
  
  return { success: true, details: 'All Markdown elements properly escaped in code blocks' };
});

allTestsPassed &= runTest('Dynamic backtick count adjustment', () => {
  const testCases = [
    { content: 'Normal text', expectedCount: 4 },
    { content: '```code```', expectedCount: 4 },
    { content: '````special````', expectedCount: 5 },
    { content: '`````extreme`````', expectedCount: 6 },
    { content: 'Mixed `single` ```triple``` ````four````', expectedCount: 5 }
  ];
  
  for (const testCase of testCases) {
    const messages = [{ role: 'user', content: testCase.content }];
    const result = exportToMarkdown(messages);
    const actualCount = determineBacktickCount(testCase.content);
    
    if (actualCount !== testCase.expectedCount) {
      return { success: false, error: `For "${testCase.content}": expected ${testCase.expectedCount} backticks, got ${actualCount}` };
    }
    
    // Verify the result uses the correct number of backticks
    const expectedBackticks = '`'.repeat(testCase.expectedCount);
    if (!result.includes(expectedBackticks)) {
      return { success: false, error: `Result doesn't contain expected ${testCase.expectedCount} backticks for "${testCase.content}"` };
    }
  }
  
  return { success: true, details: 'Dynamic backtick count adjustment working correctly' };
});

// Sub-task 4: Test complete export flow from popup to file download
console.log('\n📋 SUB-TASK 4: Test complete export flow simulation');
console.log('=================================================');

allTestsPassed &= runTest('Complete Markdown export flow simulation', () => {
  // Simulate the complete flow: messages -> exportToMarkdown -> content ready for download
  const mockMessages = [
    { role: 'user', content: 'Can you help me with this code?\n\n```python\ndef hello():\n    print("Hello, World!")\n```' },
    { role: 'assistant', content: 'Sure! That\'s a simple Python function. Here\'s what it does:\n\n# Function Analysis\n- Defines a function named `hello`\n- Prints "Hello, World!" when called' },
    { role: 'user', content: 'Thanks! What about error handling?' },
    { role: 'assistant', content: 'Good question! Here\'s an improved version:\n\n```python\ndef hello(name=None):\n    try:\n        if name:\n            print(f"Hello, {name}!")\n        else:\n            print("Hello, World!")\n    except Exception as e:\n        print(f"Error: {e}")\n```' }
  ];
  
  // Step 1: Export to Markdown
  const markdownContent = exportToMarkdown(mockMessages);
  
  // Step 2: Validate structure
  if (!markdownContent.startsWith('## conversations')) {
    return { success: false, error: 'Markdown doesn\'t start with conversations header' };
  }
  
  // Step 3: Validate all messages are present (count top-level role headers only)
  let inCodeBlock = false;
  let userCount = 0;
  let assistantCount = 0;
  
  for (const line of markdownContent.split('\n')) {
    if (line.match(/^`{4,}$/)) {
      inCodeBlock = !inCodeBlock;
    } else if (!inCodeBlock) {
      if (line === '### user') userCount++;
      if (line === '### assistant') assistantCount++;
    }
  }
  
  if (userCount !== 2 || assistantCount !== 2) {
    return { success: false, error: `Expected 2 user and 2 assistant messages, got ${userCount} user, ${assistantCount} assistant` };
  }
  
  // Step 4: Validate content escaping (all content should use 4 backticks since no content has 4+ backticks)
  if (!markdownContent.includes('````')) {
    return { success: false, error: 'Expected 4 backtick sequences for proper escaping' };
  }
  
  // Step 5: Validate no structure corruption (check only outside code blocks)
  inCodeBlock = false;
  const topLevelHeaders = [];
  
  for (const line of markdownContent.split('\n')) {
    if (line.match(/^`{4,}$/)) {
      inCodeBlock = !inCodeBlock;
    } else if (!inCodeBlock && line.startsWith('# ') && !line.startsWith('## conversations')) {
      topLevelHeaders.push(line);
    }
  }
  
  if (topLevelHeaders.length > 0) {
    return { success: false, error: 'Found corrupted top-level headers' };
  }
  
  return { success: true, details: `Complete export flow successful. Generated ${markdownContent.length} characters of valid Markdown` };
});

allTestsPassed &= runTest('Export flow with edge case content', () => {
  const edgeCaseMessages = [
    { role: 'user', content: '' }, // Empty content
    { role: 'assistant', content: '   \n\t  \n   ' }, // Whitespace only
    { role: 'user', content: '``````````\nExtreme backticks\n``````````' }, // 10 backticks
    { role: 'assistant', content: '## conversations\n### user\nContent that looks like our format\n### assistant\nMore conflicting content' } // Format-like content
  ];
  
  const result = exportToMarkdown(edgeCaseMessages);
  
  // Should handle all edge cases without errors
  if (!result || result.length === 0) {
    return { success: false, error: 'Export failed with edge case content' };
  }
  
  // Should maintain proper structure
  if (!result.startsWith('## conversations')) {
    return { success: false, error: 'Structure corrupted with edge case content' };
  }
  
  // Should have correct number of role headers (count only top-level ones)
  let inCodeBlock = false;
  let roleHeaderCount = 0;
  
  for (const line of result.split('\n')) {
    if (line.match(/^`{4,}$/)) {
      inCodeBlock = !inCodeBlock;
    } else if (!inCodeBlock && (line === '### user' || line === '### assistant')) {
      roleHeaderCount++;
    }
  }
  
  if (roleHeaderCount !== 4) {
    return { success: false, error: `Expected 4 role headers, got ${roleHeaderCount}` };
  }
  
  return { success: true, details: 'Edge case content handled correctly in complete flow' };
});

// Sub-task 5: Verify JSON export functionality unaffected
console.log('\n📋 SUB-TASK 5: Verify JSON export functionality unaffected');
console.log('======================================================');

allTestsPassed &= runTest('JSON export basic functionality', () => {
  const messages = [
    { role: 'user', content: 'Hello with "quotes" and special chars: <>&' },
    { role: 'assistant', content: 'Response with JSON-breaking chars: {}, [], "quotes"' }
  ];
  
  const jsonData = exportToJSON(messages);
  
  // Should have proper structure
  if (!jsonData.conversations || !jsonData.metadata) {
    return { success: false, error: 'JSON export missing required structure' };
  }
  
  // Should contain all messages
  if (jsonData.conversations.length !== 2) {
    return { success: false, error: `Expected 2 messages in JSON, got ${jsonData.conversations.length}` };
  }
  
  // Should be valid JSON when stringified
  try {
    const jsonString = JSON.stringify(jsonData, null, 2);
    const parsed = JSON.parse(jsonString);
    
    if (parsed.conversations[0].content !== messages[0].content) {
      return { success: false, error: 'JSON content doesn\'t match original' };
    }
  } catch (error) {
    return { success: false, error: `JSON serialization failed: ${error.message}` };
  }
  
  return { success: true, details: 'JSON export working correctly with special characters' };
});

allTestsPassed &= runTest('JSON export with Markdown-heavy content', () => {
  const messages = [
    { role: 'user', content: '# Header\n```code```\n**bold**\n*italic*\n[link](url)' },
    { role: 'assistant', content: '## Response\n````special````\n---\n> quote' }
  ];
  
  const jsonData = exportToJSON(messages);
  
  // JSON should preserve all content exactly as-is
  if (jsonData.conversations[0].content !== messages[0].content) {
    return { success: false, error: 'JSON altered user content' };
  }
  
  if (jsonData.conversations[1].content !== messages[1].content) {
    return { success: false, error: 'JSON altered assistant content' };
  }
  
  // Should be valid JSON
  try {
    JSON.stringify(jsonData);
  } catch (error) {
    return { success: false, error: `JSON with Markdown content invalid: ${error.message}` };
  }
  
  return { success: true, details: 'JSON export unaffected by Markdown content' };
});

allTestsPassed &= runTest('JSON vs Markdown export comparison', () => {
  const messages = [
    { role: 'user', content: '# This could break Markdown structure\n```code```' },
    { role: 'assistant', content: 'Response with ````four backticks````' }
  ];
  
  const jsonData = exportToJSON(messages);
  const markdownContent = exportToMarkdown(messages);
  
  // JSON should preserve original content exactly
  if (jsonData.conversations[0].content !== messages[0].content) {
    return { success: false, error: 'JSON modified original content' };
  }
  
  // Markdown should escape content in code blocks
  if (!markdownContent.includes('````') || !markdownContent.includes('`````')) {
    return { success: false, error: 'Markdown not properly escaping content' };
  }
  
  // Both should be valid in their respective formats
  try {
    JSON.stringify(jsonData);
  } catch (error) {
    return { success: false, error: `JSON export invalid: ${error.message}` };
  }
  
  if (!markdownContent.startsWith('## conversations')) {
    return { success: false, error: 'Markdown export has invalid structure' };
  }
  
  return { success: true, details: 'Both JSON and Markdown exports working correctly with different approaches' };
});

// Final validation
console.log('\n📊 INTEGRATION VALIDATION SUMMARY');
console.log('=================================');

if (allTestsPassed) {
  console.log('✅ ALL INTEGRATION TESTS PASSED!');
  console.log('\n🎯 Task 5 Validation Complete:');
  console.log('  ✓ ## conversations header is preserved');
  console.log('  ✓ ### user/assistant headers are preserved');
  console.log('  ✓ Message content is properly escaped in code blocks');
  console.log('  ✓ Complete export flow tested and working');
  console.log('  ✓ JSON export functionality unaffected');
  console.log('\n🏆 SUCCESS CRITERIA MET:');
  console.log('  ✓ No Markdown structure corruption regardless of content');
  console.log('  ✓ JSON export functionality unaffected');
  console.log('  ✓ New functionality covered by comprehensive tests');
  
  process.exit(0);
} else {
  console.log('❌ SOME INTEGRATION TESTS FAILED!');
  console.log('Please review the failed tests above.');
  process.exit(1);
}