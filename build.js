const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

// Ensure dist directory exists
if (!fs.existsSync('dist')) {
  fs.mkdirSync('dist', { recursive: true });
}

// Copy static files
const copyFiles = [
  { from: 'manifest.json', to: 'dist/manifest.json' },
  { from: 'src/popup/popup.html', to: 'dist/popup/popup.html' },
  { from: 'src/popup/popup.css', to: 'dist/popup/popup.css' }
];

copyFiles.forEach(({ from, to }) => {
  const dir = path.dirname(to);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.copyFileSync(from, to);
});

// Build TypeScript files
const buildOptions = {
  entryPoints: [
    'src/popup/popup.ts',
    'src/content/content.ts',
    'src/background/background.ts'
  ],
  bundle: true,
  outdir: 'dist',
  format: 'iife',
  target: 'es2020',
  minify: process.env.NODE_ENV === 'production',
  sourcemap: process.env.NODE_ENV !== 'production',
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development')
  }
};

if (process.argv.includes('--watch')) {
  esbuild.context(buildOptions).then(ctx => {
    ctx.watch();
    console.log('Watching for changes...');
  });
} else {
  esbuild.build(buildOptions).then(() => {
    console.log('Build completed successfully!');
  }).catch(() => process.exit(1));
}