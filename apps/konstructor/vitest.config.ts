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
        include: [
            'modules/**/*.test.ts',
            // Строка шагов: своего vitest у пакета april-ui нет, а точки
            // вместо цифр рисует только конструктор.
            '../../packages/april-ui/src/navigation/**/*.test.ts',
            // Занятая кнопка-иконка (aria-busy): её первой завёл конструктор,
            // кнопкой «Развернуть на весь экран».
            '../../packages/april-ui/src/actions/**/*.test.ts',
        ],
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
