import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves the app from /IACV/; local dev uses the root.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/IACV/' : '/',
}))
