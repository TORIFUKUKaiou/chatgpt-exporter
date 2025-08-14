#!/usr/bin/env node

/**
 * Build analysis script for performance optimization
 * Analyzes bundle sizes, dependencies, and performance metrics
 */

const fs = require('fs');
const path = require('path');

const DIST_DIR = 'dist';

console.log('🔍 Analyzing extension build...');

if (!fs.existsSync(DIST_DIR)) {
  console.error('❌ Dist directory not found. Run "npm run build" first.');
  process.exit(1);
}

// Analyze file sizes
function analyzeFileSizes() {
  console.log('\n📊 File Size Analysis:');
  
  const files = [];
  
  function scanDirectory(dir, prefix = '') {
    const items = fs.readdirSync(dir);
    
    items.forEach(item => {
      const itemPath = path.join(dir, item);
      const stats = fs.statSync(itemPath);
      const relativePath = path.join(prefix, item);
      
      if (stats.isDirectory()) {
        scanDirectory(itemPath, relativePath);
      } else {
        files.push({
          path: relativePath,
          size: stats.size,
          type: path.extname(item).slice(1) || 'no-ext'
        });
      }
    });
  }
  
  scanDirectory(DIST_DIR);
  
  // Sort by size (largest first)
  files.sort((a, b) => b.size - a.size);
  
  // Display files
  files.forEach(file => {
    const sizeKB = (file.size / 1024).toFixed(2);
    const sizeBar = '█'.repeat(Math.min(Math.floor(file.size / 1024 / 2), 50));
    console.log(`  ${file.path.padEnd(30)} ${sizeKB.padStart(8)} KB ${sizeBar}`);
  });
  
  // Summary by file type
  const typeStats = {};
  files.forEach(file => {
    if (!typeStats[file.type]) {
      typeStats[file.type] = { count: 0, size: 0 };
    }
    typeStats[file.type].count++;
    typeStats[file.type].size += file.size;
  });
  
  console.log('\n📋 Summary by file type:');
  Object.entries(typeStats)
    .sort(([,a], [,b]) => b.size - a.size)
    .forEach(([type, stats]) => {
      const sizeKB = (stats.size / 1024).toFixed(2);
      console.log(`  ${type.padEnd(10)} ${stats.count.toString().padStart(3)} files  ${sizeKB.padStart(8)} KB`);
    });
  
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  console.log(`\n📊 Total: ${files.length} files, ${(totalSize / 1024).toFixed(2)} KB`);
  
  return { files, typeStats, totalSize };
}

// Analyze JavaScript bundles
function analyzeJavaScriptBundles() {
  console.log('\n🔍 JavaScript Bundle Analysis:');
  
  const jsFiles = fs.readdirSync(DIST_DIR)
    .filter(file => file.endsWith('.js'))
    .map(file => {
      const filePath = path.join(DIST_DIR, file);
      const content = fs.readFileSync(filePath, 'utf8');
      const stats = fs.statSync(filePath);
      
      return {
        name: file,
        size: stats.size,
        lines: content.split('\n').length,
        minified: !content.includes('\n  '), // Simple heuristic
        hasSourceMap: content.includes('//# sourceMappingURL=')
      };
    });
  
  jsFiles.forEach(file => {
    const sizeKB = (file.size / 1024).toFixed(2);
    const status = file.minified ? '✅ Minified' : '⚠️  Not minified';
    const sourceMap = file.hasSourceMap ? '🗺️  Source map' : '❌ No source map';
    
    console.log(`  ${file.name}:`);
    console.log(`    Size: ${sizeKB} KB (${file.lines} lines)`);
    console.log(`    Status: ${status}, ${sourceMap}`);
  });
  
  return jsFiles;
}

// Check for optimization opportunities
function checkOptimizationOpportunities(files, jsFiles) {
  console.log('\n🚀 Optimization Opportunities:');
  
  const opportunities = [];
  
  // Large files
  const largeFiles = files.filter(file => file.size > 50 * 1024); // > 50KB
  if (largeFiles.length > 0) {
    opportunities.push({
      type: 'Large Files',
      description: `${largeFiles.length} files are larger than 50KB`,
      files: largeFiles.map(f => `${f.path} (${(f.size / 1024).toFixed(2)} KB)`)
    });
  }
  
  // Unminified JS
  const unminifiedJS = jsFiles.filter(file => !file.minified);
  if (unminifiedJS.length > 0) {
    opportunities.push({
      type: 'Unminified JavaScript',
      description: `${unminifiedJS.length} JS files are not minified`,
      files: unminifiedJS.map(f => f.name)
    });
  }
  
  // Missing source maps in development
  const noSourceMaps = jsFiles.filter(file => !file.hasSourceMap);
  if (noSourceMaps.length > 0 && process.env.NODE_ENV !== 'production') {
    opportunities.push({
      type: 'Missing Source Maps',
      description: `${noSourceMaps.length} JS files have no source maps (development)`,
      files: noSourceMaps.map(f => f.name)
    });
  }
  
  // Display opportunities
  if (opportunities.length === 0) {
    console.log('  ✅ No optimization opportunities found!');
  } else {
    opportunities.forEach(opp => {
      console.log(`  ⚠️  ${opp.type}: ${opp.description}`);
      opp.files.forEach(file => console.log(`    - ${file}`));
    });
  }
  
  return opportunities;
}

// Performance recommendations
function generateRecommendations(analysis) {
  console.log('\n💡 Performance Recommendations:');
  
  const recommendations = [];
  
  // Size-based recommendations
  if (analysis.totalSize > 1024 * 1024) { // > 1MB
    recommendations.push('Consider code splitting for large bundles');
  }
  
  if (analysis.jsFiles.some(f => f.size > 100 * 1024)) { // > 100KB JS files
    recommendations.push('Large JavaScript files detected - consider lazy loading');
  }
  
  // General recommendations
  recommendations.push('Enable gzip compression on the server');
  recommendations.push('Consider using tree shaking to remove unused code');
  recommendations.push('Optimize images and assets');
  recommendations.push('Use Chrome DevTools to profile runtime performance');
  
  if (recommendations.length === 0) {
    console.log('  ✅ Build is well optimized!');
  } else {
    recommendations.forEach((rec, index) => {
      console.log(`  ${index + 1}. ${rec}`);
    });
  }
}

// Run analysis
try {
  const sizeAnalysis = analyzeFileSizes();
  const jsAnalysis = analyzeJavaScriptBundles();
  const opportunities = checkOptimizationOpportunities(sizeAnalysis.files, jsAnalysis);
  
  const analysis = {
    ...sizeAnalysis,
    jsFiles: jsAnalysis,
    opportunities
  };
  
  generateRecommendations(analysis);
  
  // Save analysis report
  const reportPath = path.join(DIST_DIR, 'build-analysis.json');
  fs.writeFileSync(reportPath, JSON.stringify(analysis, null, 2));
  console.log(`\n📄 Analysis report saved to: ${reportPath}`);
  
  console.log('\n✅ Build analysis completed!');
  
} catch (error) {
  console.error('❌ Analysis failed:', error.message);
  process.exit(1);
}