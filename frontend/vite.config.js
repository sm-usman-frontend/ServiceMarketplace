import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
// Web dev mein relative /api/v1 calls Laravel backend ko proxy hoti hain.
// Target badalna ho to frontend/.env.local mein VITE_DEV_API_PROXY set karo
// (masalan http://192.168.1.10:8000 jab backend dusri machine par ho).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    optimizeDeps: { entries: ['index.html'] },
    server: {
      watch: { ignored: ['**/android/**', '**/ios/**', '**/test-results/**'] },
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_PROXY || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
    },
  }
})
