import { defineConfig } from 'vite';

export default defineConfig({
  // Set base to relative to allow seamless deployments on GitHub Pages or static hosts
  base: './',
  build: {
    outDir: 'dist',
    minify: 'esbuild',
    sourcemap: false
  }
});
