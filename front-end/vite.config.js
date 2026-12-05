import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Tek dosya çıktısı: dist/index.html — PyWebView bunu doğrudan açar,
// ayrı JS/CSS/font dosyası aramaz (file:// altında modül yükleme sorunları da olmaz).
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  build: { assetsInlineLimit: 100000000 },
});
