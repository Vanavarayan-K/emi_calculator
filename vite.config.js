import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Relative base so the build works under GitHub Pages' /<repo-name>/ subpath
  // (and locally / on any host) without hardcoding the repo name.
  base: './',
  plugins: [react()],
})
