import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  optimizeDeps: {
    include: [
      '@uiw/react-codemirror',
      '@codemirror/lang-json',
      '@codemirror/view',
      '@codemirror/search',
      'pdfjs-dist',
      'jspdf',
      'html-to-image',
      '@xyflow/react',
      'react-markdown',
      '@hookform/resolvers/zod',
      'react-hook-form',
      'zod',
      'recharts',
      'papaparse',
      '@tanstack/react-table',
    ],
  },
  plugins: [react(), tailwind()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    watch: { ignored: ['**/.cache/**', '**/qa/**', '**/.claude-flow/**'] },
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/.cache/**',
        '**/qa/**',
        '**/.claude-flow/**',
      ],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/framer-motion/') || id.includes('/node_modules/motion-'))
            return 'motion'
        },
      },
    },
  },
})
