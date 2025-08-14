// Temporary test file for determineBacktickCount function

// Copy the functions from export.ts for testing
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

// Test cases
console.log('Testing determineBacktickCount function:');
console.log('');

// Test case 1: No backticks
const test1 = 'Hello world';
console.log(`Test 1 - No backticks: "${test1}"`);
console.log(`Result: ${determineBacktickCount(test1)} (expected: 4)`);
console.log('');

// Test case 2: Single backticks
const test2 = 'Some `code` here';
console.log(`Test 2 - Single backticks: "${test2}"`);
console.log(`Result: ${determineBacktickCount(test2)} (expected: 4)`);
console.log('');

// Test case 3: Triple backticks (standard code block)
const test3 = '```javascript\nconsole.log("hello");\n```';
console.log(`Test 3 - Triple backticks: "${test3}"`);
console.log(`Result: ${determineBacktickCount(test3)} (expected: 4)`);
console.log('');

// Test case 4: Four backticks
const test4 = '````markdown\n```code```\n````';
console.log(`Test 4 - Four backticks: "${test4}"`);
console.log(`Result: ${determineBacktickCount(test4)} (expected: 5)`);
console.log('');

// Test case 5: Six backticks
const test5 = '``````\nsome content\n``````';
console.log(`Test 5 - Six backticks: "${test5}"`);
console.log(`Result: ${determineBacktickCount(test5)} (expected: 7)`);
console.log('');

// Test case 6: Empty string
const test6 = '';
console.log(`Test 6 - Empty string: "${test6}"`);
console.log(`Result: ${determineBacktickCount(test6)} (expected: 4)`);
console.log('');

// Test case 7: null/undefined
console.log(`Test 7 - null: ${determineBacktickCount(null)} (expected: 4)`);
console.log(`Test 8 - undefined: ${determineBacktickCount(undefined)} (expected: 4)`);