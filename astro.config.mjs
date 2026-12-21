import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

const deployTarget = process.env.DEPLOY_TARGET === 'node' ? 'node' : 'vercel';

export default defineConfig({
  output: 'server',
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  adapter:
    deployTarget === 'node'
      ? node({ mode: 'standalone' })
      : vercel(),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      external: ['pdfmake', 'exceljs'],
    },
  },
});
