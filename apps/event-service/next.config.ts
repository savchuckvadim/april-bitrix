import type { NextConfig } from 'next';

// В проде приложение живёт под префиксом на next.april-app.ru/service
// (см. deploy/nginx/next.april-app.ru.conf): в корне того же домена стоит
// kpi-sales, поэтому отрезать префикс на прокси нельзя — Next должен сам
// знать про basePath и отдавать /service/_next/*.
//
// В dev (`next dev`) basePath пустой — localhost:3000 работает как раньше,
// без префикса. Сменить префикс можно через NEXT_PUBLIC_BASE_PATH на сборке;
// чтобы убрать его совсем (переезд на свой поддомен) — правится DEFAULT_BASE_PATH.
const DEFAULT_BASE_PATH =
    process.env.NODE_ENV === 'production' ? '/service' : '';
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || DEFAULT_BASE_PATH;

const nextConfig: NextConfig = {
    basePath: basePath || undefined,
    env: {
        LOG_FILE_PATH: process.env.LOG_FILE_PATH,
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
        '@workspace/ui',
        '@workspace/april-ui',
        '@workspace/bitrix',
        '@workspace/bx',
        '@workspace/pbx',
    ],
};

export default nextConfig;
