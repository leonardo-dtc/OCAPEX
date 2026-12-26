import { getViteConfig } from 'astro/config';

// getViteConfig lets component tests import .astro files (Astro container API).
export default getViteConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/components/**/*.test.ts'],
    environment: 'node',
    // The deploy's machine is slower than a laptop.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
} as never);
