import type { NextConfig } from 'next';

// Проверяем наличие обязательных переменных окружения
const requiredEnvVars = ['IN_BITRIX', 'LOG_FILE_PATH'];
for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
        console.error(`Missing required environment variable: ${envVar}`);
        throw new Error(`Missing required environment variable: ${envVar}`);
    }
}

const nextConfig: NextConfig = {
    allowedDevOrigins: [

        'https://*.bitrix24.ru',
    ],
    env: {
        LOG_FILE_PATH: process.env.LOG_FILE_PATH,
        IN_BITRIX: process.env.IN_BITRIX,
        YANDEX_ID: process.env.YANDEX_ID,
    },
    // Добавляем поддержку TypeScript для конфигурации
    typescript: {
        // Включаем проверку типов при сборке
        ignoreBuildErrors: false,
    },
    // Настройки для монорепозитория
    transpilePackages: [
        '@workspace/ui',
        '@workspace/nest-admin-api',
        '@workspace/nest-konstructor-api',
        '@workspace/site-media',
    ],
};

export default nextConfig;
