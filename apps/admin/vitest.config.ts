import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
    // Инлайн-конфиг PostCSS, как в apps/kpi-sales: без него Vite ищет
    // postcss.config.mjs приложения (плагин @tailwindcss/postcss, недоступный
    // в тестах) и роняет файлы, чей импорт доходит до CSS april-ui.
    css: { postcss: {} },
    resolve: {
        alias: {
            '@workspace/ui': path.resolve(__dirname, '../../packages/ui/src'),
            '@bitrix': path.resolve(__dirname, '../../packages/bitrix/src'),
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
                inline: [/@workspace\//, /packages[\\/][^\\/]+[\\/]src/],
            },
        },
    },
});
