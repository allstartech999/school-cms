import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '../', '')

  return {
    envDir: '../',
    plugins: [
      react(),
      tailwindcss(),
    ],
    build: {
      outDir: '../dist',
      emptyOutDir: true,
    },
    test: {
      environment: 'jsdom',
      globals: true,
    },
    server: {
      host: true,
      port: 8082,
      allowedHosts: true,
      proxy: {
        '/api': {
          target: `http://localhost:${env.PORT || 8080}`,
          changeOrigin: true,
        },
        '/uploads': {
          target: `http://localhost:${env.PORT || 8080}`,
          changeOrigin: true,
        },
      },
    },
  }
})
