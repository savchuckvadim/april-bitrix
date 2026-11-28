import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        // тесты чистой логики: браузерная среда не нужна
        environment: 'node',
        include: ['src/**/*.test.ts'],
        server: {
            deps: {
                // workspace-пакеты — сырые TS-исходники, vitest должен их транспилить
                inline: [/@workspace\//, /packages[\\/][^\\/]+[\\/]src/],
            },
        },
    },
});
