import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Trang danh sách bài ghim trên diễn đàn Hiệp Sĩ (nguồn tin tức)
const FORUM_NEWS_PATH = '/app/index.php?for=forum&do=setting&uid=3&p=0&sz=15';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Khi dev: proxy giống nginx trong Docker (xem nginx.conf)
    proxy: {
      '/api/hso-news': {
        target: 'http://forum.knightageonline.com',
        changeOrigin: true,
        rewrite: () => FORUM_NEWS_PATH,
      },
      // Phải đặt SAU '/api/hso-news' (Vite dùng mục khớp đầu tiên)
      '/api': { target: 'http://localhost:4000', changeOrigin: false },
      '/uploads': { target: 'http://localhost:4000', changeOrigin: false },
    },
  },
});
