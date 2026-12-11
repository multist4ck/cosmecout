import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { defineConfig } from 'vite';

/**
 * Build dédié à l'intégration WordPress via le shortcode [cosmecout].
 * Produit des fichiers JS et CSS déterministes dans wordpress/cosmecout-plugin/assets/.
 */
export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'wordpress/cosmecout-plugin/assets'),
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: path.resolve(__dirname, 'src/wp-entry.ts'),
      name: 'CosmeCoutWidget',
      formats: ['iife'],
      fileName: () => 'cosmecout.js',
    },
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.names?.some((name) => name.endsWith('.css'))) {
            return 'cosmecout.css';
          }
          return 'asset-[name][extname]';
        },
      },
    },
  },
});
