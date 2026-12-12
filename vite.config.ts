import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative links, so the build works under https://<you>.github.io/<repository>/ whatever the repository is called.
  base: './',
  build: {
    rollupOptions: {
      // The game and the voice test page are both built.
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        voice: fileURLToPath(new URL('./voice.html', import.meta.url)),
      },
    },
  },
});
