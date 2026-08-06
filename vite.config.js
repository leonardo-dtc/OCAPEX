import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        theTeam: resolve(__dirname, 'the-team.html'),
        ourMission: resolve(__dirname, 'our-mission.html'),
        events: resolve(__dirname, 'events.html'),
        gallery: resolve(__dirname, 'gallery.html')
      }
    }
  }
});
