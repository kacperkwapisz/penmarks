import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// The home page (index.html) and a plain-JS test page (vanilla.html). Both
// import the library by its package name, the way an app would.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^penmarks\/react$/, replacement: path('./src/react.tsx') },
      { find: /^penmarks$/, replacement: path('./src/index.ts') },
      { find: /^@\//, replacement: path('./site/') },
    ],
  },
  server: { port: 4817, strictPort: true },
  build: {
    outDir: 'site-dist',
    rolldownOptions: {
      input: {
        home: path('./index.html'),
        vanilla: path('./vanilla.html'),
      },
    },
  },
});
