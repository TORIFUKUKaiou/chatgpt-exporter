const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const isProduction = process.env.NODE_ENV === 'production';
const isWatch = process.argv.includes('--watch');

console.log(`Building in ${isProduction ? 'production' : 'development'} mode...`);

// Ensure dist directory exists
if (!fs.existsSync('dist')) {
  fs.mkdirSync('dist', { recursive: true });
}

// Copy static files with optimization
const copyFiles = [
  { from: 'manifest.json', to: 'dist/manifest.json' },
  { from: 'src/popup/popup.html', to: 'dist/popup/popup.html' },
  { from: 'src/popup/popup.css', to: 'dist/popup/popup.css' },
];

copyFiles.forEach(({ from, to }) => {
  const dir = path.dirname(to);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Copy file with potential optimization
  if (from.endsWith('.css') && isProduction) {
    // Minify CSS in production
    let cssContent = fs.readFileSync(from, 'utf8');
    cssContent = cssContent
      .replace(/\/\*[\s\S]*?\*\//g, '') // Remove comments
      .replace(/\s+/g, ' ') // Collapse whitespace
      .replace(/;\s*}/g, '}') // Remove unnecessary semicolons
      .trim();
    fs.writeFileSync(to, cssContent);
  } else {
    fs.copyFileSync(from, to);
  }
});

// Advanced build options for production optimization
const buildOptions = {
  entryPoints: ['src/popup/popup.ts', 'src/content/content.ts', 'src/background/background.ts'],
  bundle: true,
  outdir: 'dist',
  format: 'iife',
  target: 'es2020',
  minify: isProduction,
  sourcemap: !isProduction,
  treeShaking: true,

  // Production optimizations
  ...(isProduction && {
    minifyWhitespace: true,
    minifyIdentifiers: true,
    minifySyntax: true,
    keepNames: false,
    drop: ['console', 'debugger'],
    legalComments: 'none',

    // Advanced optimizations
    define: {
      'process.env.NODE_ENV': '"production"',
    },
  }),

  // Development optimizations
  ...(!isProduction && {
    define: {
      'process.env.NODE_ENV': '"development"',
    },
  }),

  // Shared optimizations
  splitting: false, // Chrome extensions don't support ES modules yet
  chunkNames: '[name]-[hash]',
  assetNames: '[name]-[hash]',

  // Plugin for additional optimizations
  plugins: [
    {
      name: 'chrome-extension-optimizer',
      setup(build) {
        // Log build start
        build.onStart(() => {
          console.log(`Starting ${isProduction ? 'production' : 'development'} build...`);
        });

        // Log build end with file sizes
        build.onEnd(result => {
          if (result.errors.length === 0) {
            console.log('Build completed successfully!');

            // Log file sizes in production
            if (isProduction) {
              const distFiles = fs.readdirSync('dist', { recursive: true });
              console.log('\nProduction build sizes:');
              distFiles.forEach(file => {
                if (typeof file === 'string' && file.endsWith('.js')) {
                  const filePath = path.join('dist', file);
                  const stats = fs.statSync(filePath);
                  const sizeKB = (stats.size / 1024).toFixed(2);
                  console.log(`  ${file}: ${sizeKB} KB`);
                }
              });
            }
          }
        });
      },
    },
  ],
};

// Build or watch
if (isWatch) {
  esbuild
    .context(buildOptions)
    .then(ctx => {
      ctx.watch();
      console.log('Watching for changes...');
    })
    .catch(error => {
      console.error('Watch setup failed:', error);
      process.exit(1);
    });
} else {
  esbuild
    .build(buildOptions)
    .then(() => {
      if (isProduction) {
        console.log('\n✅ Production build optimized and ready for distribution!');
        console.log('📦 Extension package is in the dist/ directory');
      }
    })
    .catch(error => {
      console.error('Build failed:', error);
      process.exit(1);
    });
}
