import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
    resolve: {
        alias: {
            '@workspace/ui': path.resolve(__dirname, '../../packages/ui/src'),
            '@': path.resolve(__dirname, '.'),
        },
    },
    // Компоненты пишутся без `import React` (новый JSX-рантайм, как у Next):
    // тесты разметки рендерят их в строку, и классический рантайм esbuild
    // падал бы на «React is not defined».
    esbuild: { jsx: 'automatic' },
    test: {
        environment: 'node',
        // `app/**` — серверная часть (реестр метрик, route-хелперы): она
        // тоже заслуживает тестов, а жила вне прогона.
        // + чистые утилиты @workspace/ui, на которых стоят контролы
        // event-sales: своего vitest у пакета ui нет.
        include: [
            'modules/**/*.test.ts',
            'app/**/*.test.ts',
            '../../packages/ui/src/lib/**/*.test.ts',
            // Черты темы и скрипт инициализации: своего vitest у пакета
            // theme тоже нет, а «Звонки» — главный потребитель черт.
            '../../packages/theme/src/**/*.test.ts',
            // Связь с бэкендом: у пакета april-ui своего vitest тоже нет.
            '../../packages/april-ui/src/feedback/connection/**/*.test.ts',
        ],
        server: {
            deps: {
                // workspace-пакеты — сырые TS-исходники, vitest должен их
                // транспилить (матчим и имя пакета, и реальный путь симлинка)
                inline: [/@workspace\//, /packages[\\/][^\\/]+[\\/]src/],
            },
        },
    },
});
