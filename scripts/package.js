#!/usr/bin/env node

/**
 * Extension packaging script for distribution
 * Creates optimized extension package ready for Chrome Web Store
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const DIST_DIR = 'dist';
const PACKAGE_DIR = 'package';
const PACKAGE_NAME = 'chatgpt-export-extension.zip';

console.log('🚀 Starting extension packaging process...');

// Ensure dist directory exists and is built
if (!fs.existsSync(DIST_DIR)) {
    console.error('❌ Dist directory not found. Run "npm run build" first.');
    process.exit(1);
}

// Clean package directory
if (fs.existsSync(PACKAGE_DIR)) {
    fs.rmSync(PACKAGE_DIR, { recursive: true, force: true });
}
fs.mkdirSync(PACKAGE_DIR, { recursive: true });

// Validate required files
const requiredFiles = [
    'manifest.json',
    'popup/popup.html',
    'popup/popup.css',
    'popup/popup.js',
    'content/content.js',
    'background/background.js'
];

console.log('📋 Validating required files...');
const missingFiles = [];

requiredFiles.forEach(file => {
    const filePath = path.join(DIST_DIR, file);
    if (!fs.existsSync(filePath)) {
        missingFiles.push(file);
    }
});

if (missingFiles.length > 0) {
    console.error('❌ Missing required files:', missingFiles);
    process.exit(1);
}

// Validate manifest.json
console.log('🔍 Validating manifest.json...');
try {
    const manifestPath = path.join(DIST_DIR, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    // Check required manifest fields
    const requiredFields = ['name', 'version', 'manifest_version', 'permissions'];
    const missingFields = requiredFields.filter(field => !manifest[field]);

    if (missingFields.length > 0) {
        console.error('❌ Missing required manifest fields:', missingFields);
        process.exit(1);
    }

    console.log(`✅ Manifest validation passed (v${manifest.version})`);
} catch (error) {
    console.error('❌ Invalid manifest.json:', error.message);
    process.exit(1);
}

// Calculate file sizes
console.log('📊 Analyzing build sizes...');
const fileSizes = {};
let totalSize = 0;

function calculateDirectorySize(dir, prefix = '') {
    const items = fs.readdirSync(dir);

    items.forEach(item => {
        const itemPath = path.join(dir, item);
        const stats = fs.statSync(itemPath);
        const relativePath = path.join(prefix, item);

        if (stats.isDirectory()) {
            calculateDirectorySize(itemPath, relativePath);
        } else {
            fileSizes[relativePath] = stats.size;
            totalSize += stats.size;
        }
    });
}

calculateDirectorySize(DIST_DIR);

// Display file sizes
console.log('\n📦 Build analysis:');
Object.entries(fileSizes)
    .sort(([, a], [, b]) => b - a)
    .forEach(([file, size]) => {
        const sizeKB = (size / 1024).toFixed(2);
        console.log(`  ${file}: ${sizeKB} KB`);
    });

const totalSizeKB = (totalSize / 1024).toFixed(2);
const totalSizeMB = (totalSize / 1024 / 1024).toFixed(2);
console.log(`\n📊 Total size: ${totalSizeKB} KB (${totalSizeMB} MB)`);

// Check size limits (Chrome Web Store has a 128MB limit)
const MAX_SIZE_MB = 128;
if (totalSize > MAX_SIZE_MB * 1024 * 1024) {
    console.warn(`⚠️  Package size (${totalSizeMB} MB) exceeds Chrome Web Store limit (${MAX_SIZE_MB} MB)`);
}

// Create ZIP package
console.log('\n📦 Creating extension package...');
try {
    const packagePath = path.join(PACKAGE_DIR, PACKAGE_NAME);

    // Use system zip command for better compression
    const zipCommand = process.platform === 'win32'
        ? `powershell Compress-Archive -Path "${DIST_DIR}\\*" -DestinationPath "${packagePath}"`
        : `cd ${DIST_DIR} && zip -r "../${packagePath}" .`;

    execSync(zipCommand, { stdio: 'inherit' });

    // Get final package size
    const packageStats = fs.statSync(packagePath);
    const packageSizeKB = (packageStats.size / 1024).toFixed(2);
    const packageSizeMB = (packageStats.size / 1024 / 1024).toFixed(2);

    console.log(`✅ Package created: ${packagePath}`);
    console.log(`📊 Package size: ${packageSizeKB} KB (${packageSizeMB} MB)`);

    // Calculate compression ratio
    const compressionRatio = ((1 - packageStats.size / totalSize) * 100).toFixed(1);
    console.log(`🗜️  Compression: ${compressionRatio}% reduction`);

} catch (error) {
    console.error('❌ Failed to create package:', error.message);
    process.exit(1);
}

// Generate package info
const packageInfo = {
    name: 'chatgpt-export-extension',
    version: JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'manifest.json'), 'utf8')).version,
    buildDate: new Date().toISOString(),
    totalSize: totalSize,
    packageSize: fs.statSync(path.join(PACKAGE_DIR, PACKAGE_NAME)).size,
    files: fileSizes
};

fs.writeFileSync(
    path.join(PACKAGE_DIR, 'package-info.json'),
    JSON.stringify(packageInfo, null, 2)
);

console.log('\n🎉 Extension packaging completed successfully!');
console.log(`📁 Package location: ${path.join(PACKAGE_DIR, PACKAGE_NAME)}`);
console.log('🚀 Ready for Chrome Web Store submission!');