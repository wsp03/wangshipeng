import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  base: '/admin/',
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        silenceDeprecations: ['legacy-js-api', 'slash-div']
      }
    }
  },
  server: {
    port: 5173,
    // 对于 Vite 6：
    allowedHosts: true, 
    
    // 如果你是 Vite 5 及以下版本，尝试使用 hmr 配置（针对内网穿透/云环境）：
    hmr: {
      clientPort: 8888 // 云环境通常是 https 8888
    },
    proxy: {
      '/api': {
        target: process.env.VITE_API_BACKEND || 'http://0.0.0.0:8888',
        changeOrigin: true
      },
      '/images': {
        target: process.env.VITE_API_BACKEND || 'http://0.0.0.0:8888',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'element-plus': ['element-plus'],
          'vditor': ['vditor'],
          'echarts': ['echarts']
        }
      }
    }
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  }
})
