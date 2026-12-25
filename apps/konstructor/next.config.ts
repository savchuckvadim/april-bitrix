import { createRequire } from 'node:module';
import path from 'node:path';
import type { NextConfig } from 'next';

// Проверяем наличие обязательных переменных окружения
const requiredEnvVars = [
    'IN_BITRIX',
    'LOG_FILE_PATH',
    'PORT',
];
for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
        console.error(`Missing required environment variable: ${envVar}`);
        throw new Error(`Missing required environment variable: ${envVar}`);
    }
}

// В проде приложение живёт под префиксом на next.april-app.ru/konstructor
// (см. deploy/nginx/next.april-app.ru.conf): в корне того же домена стоит
// kpi-sales, поэтому отрезать префикс на прокси нельзя — Next должен сам
// знать про basePath и отдавать /konstructor/_next/*.
//
// В dev (`next dev`) basePath пустой — localhost работает как раньше,
// без префикса. Сменить префикс можно через NEXT_PUBLIC_BASE_PATH на сборке;
// чтобы убрать его совсем (переезд на свой поддомен) — правится DEFAULT_BASE_PATH.
const DEFAULT_BASE_PATH = process.env.NODE_ENV === 'production' ? '/konstructor' : '';
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || DEFAULT_BASE_PATH;

// pdf.js (превью PDF через react-pdf) в обычной сборке требует свежий браузер:
// Promise.withResolvers и другое из ES2024. У клиентов на Windows 7 потолок —
// Chrome 109, превью там падало «Promise.withResolvers is not a function».
// Прод-сборка подменяет pdf.js на его legacy-сборку (с полифилами) той версии,
// на которой стоит react-pdf; воркер тоже legacy — см.
// modules/shared/lib/pdf-worker.ts. Dev (turbopack) идёт на обычной сборке.
const requireFromApp = createRequire(path.join(process.cwd(), 'package.json'));
const PDFJS_LEGACY_BUILD = requireFromApp.resolve('pdfjs-dist/legacy/build/pdf.mjs', {
    paths: [path.dirname(requireFromApp.resolve('react-pdf/package.json'))],
});

const nextConfig: NextConfig = {
    basePath: basePath || undefined,
    webpack: config => {
        config.resolve.alias = { ...config.resolve.alias, 'pdfjs-dist$': PDFJS_LEGACY_BUILD };
        return config;
    },
    env: {
        LOG_FILE_PATH: process.env.LOG_FILE_PATH,
        IN_BITRIX: process.env.IN_BITRIX,
        NEXT_PUBLIC_BASE_PATH: basePath,
    },
    // Добавляем поддержку TypeScript для конфигурации
    typescript: {
        // Включаем проверку типов при сборке
        ignoreBuildErrors: false,
    },
    // Настройки для монорепозитория
    transpilePackages: [
        '@workspace/api',
        '@workspace/app-metrics',
        '@workspace/ui',
        '@workspace/april-ui',
        '@workspace/theme',
        '@workspace/bitrix',
        '@workspace/bx',
        '@workspace/crm-contacts',
        '@workspace/pbx',
        '@workspace/pbx-data',
        '@workspace/nest-konstructor-api',
    ],
};

export default nextConfig;
