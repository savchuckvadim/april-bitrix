import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
    // экраны с JSX рендерятся в тестах без `import React` (как в Next)
    esbuild: { jsx: 'automatic' },
    resolve: {
        alias: {
            '@bitrix': path.resolve(__dirname, '../../packages/bitrix/src'),
            '@workspace/ui': path.resolve(__dirname, '../../packages/ui/src'),
            '@workspace/app-metrics': path.resolve(
                __dirname,
                '../../packages/app-metrics/src/index.ts',
            ),
            '@': path.resolve(__dirname, '.'),
        },
    },
    test: {
        environment: 'node',
        include: ['modules/**/*.test.ts'],
        server: {
            deps: {
                // workspace-пакеты — сырые TS-исходники, vitest должен их
                // транспилить (матчим и имя пакета, и реальный путь симлинка)
                inline: [
                    /@workspace\//,
                    /@bitrix\//,
                    /packages[\\/][^\\/]+[\\/]src/,
                ],
            },
        },
    },
});
