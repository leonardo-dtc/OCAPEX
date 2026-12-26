import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  site: 'https://ocapex.com',
  build: { format: 'file', inlineStylesheets: 'always' },
  trailingSlash: 'never',
  // The next page is fetched while the pointer rests on its link, so it opens at once (not on Save-Data).
  prefetch: { prefetchAll: true },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "media-src 'self'",
        "connect-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "form-action 'self'",
      ],
    },
  },
  fonts: [
    {
      // One variable file covers every weight the site uses, 400 body to 900 display.
      provider: fontProviders.fontsource(),
      name: 'Golos Text',
      cssVariable: '--font-golos',
      weights: ['400 900'],
      styles: ['normal'],
      fallbacks: ['Helvetica Neue', 'Arial', 'sans-serif'],
    },
    {
      // Handwritten notes only: captions, chart labels, margin notes.
      provider: fontProviders.fontsource(),
      name: 'Mynerve',
      cssVariable: '--font-mynerve',
      weights: [400],
      styles: ['normal'],
      fallbacks: ['cursive'],
    },
  ],
});
