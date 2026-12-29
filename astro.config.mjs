import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://optimalfloorcare.com',
  trailingSlash: 'always',
  output: 'static',
  outDir: './dist/client',
  build: {
    format: 'directory',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
