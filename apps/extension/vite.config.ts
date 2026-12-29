import { defineConfig } from 'vite';
import { crx } from '@crxjs/vite-plugin';
import { resolve } from 'path';
import manifest from './manifest.json';

export default defineConfig(() => {
  return {
    plugins: [
      crx({ manifest }),
    ],
    resolve: {
      alias: {
        '@': resolve(__dirname, './src'),
        '@yowu-devtools/shared': resolve(__dirname, '../../packages/shared/src'),
      },
    },
    build: {
      // Set here because the default of Vite moves to newer browsers with each
      // major version. The manifest allows Chrome 102 and later.
      target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
      outDir: 'dist',
      emptyDirBeforeWrite: true,
      // CRXJS handles rollup input automatically from manifest
    },
  };
});
