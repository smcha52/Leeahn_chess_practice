import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages 하위 경로 배포용 base
  base: '/Leeahn_chess_practice/',
  plugins: [react()],
})
