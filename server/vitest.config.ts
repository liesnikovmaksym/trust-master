import { defineConfig } from 'vitest/config';

// Тести API ходять в окрему базу trustmaster_test, щоб не чіпати дані розробки.
// Локально її створює й мігрує test/global-setup.ts у тому ж Docker-контейнері; у CI адресу дає TEST_DATABASE_URL.
const TEST_DB = process.env.TEST_DATABASE_URL ?? 'postgresql://trustmaster:trustmaster@localhost:5432/trustmaster_test?schema=public';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/global-setup.ts'],
    env: { DATABASE_URL: TEST_DB, RESULTS_KEY: 'test-results-key', NODE_ENV: 'test' },
    // тести API ділять одну базу, тому файли йдуть по черзі
    fileParallelism: false,
    testTimeout: 15_000,
  },
});
