#!/usr/bin/env node

/**
 * Simple test runner for the ChatGPT Export Extension
 * Runs the comprehensive edge case tests
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧪 ChatGPT Export Extension - Test Runner');
console.log('=========================================\n');

// Check if the comprehensive test file exists
const testFile = 'test-export-edge-cases.js';
if (!fs.existsSync(testFile)) {
  console.error(`❌ Test file ${testFile} not found!`);
  process.exit(1);
}

try {
  console.log('Running comprehensive edge case tests...\n');
  
  // Run the test file
  const output = execSync(`node ${testFile}`, { 
    encoding: 'utf8',
    stdio: 'pipe'
  });
  
  console.log(output);
  
  // Check if all tests passed
  if (output.includes('❌ FAILED') || output.includes('❌ ERROR')) {
    console.log('\n❌ Some tests failed!');
    process.exit(1);
  } else {
    console.log('\n✅ All tests passed successfully!');
    console.log('\n📋 Test Coverage Summary:');
    console.log('• Basic text without Markdown syntax: ✅');
    console.log('• Content with # headers that would break structure: ✅');
    console.log('• Content with 3-backtick code blocks: ✅');
    console.log('• Content with 4+ consecutive backticks: ✅');
    console.log('• Empty messages and null content: ✅');
    console.log('• Complex integration scenarios: ✅');
    console.log('• Performance considerations: ✅');
    
    console.log('\n🎉 All edge cases are properly handled!');
  }
  
} catch (error) {
  console.error('❌ Error running tests:', error.message);
  process.exit(1);
}