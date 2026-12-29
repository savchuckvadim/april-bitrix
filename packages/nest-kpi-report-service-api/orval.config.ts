// packages/nest-kpi-report-service-api/orval.config.ts
// Бэкенд: back/apps/kpi-report-service (defaultPort 3003, swagger /docs/api, json /docs/api-json).
// Для генерации бэкенд должен быть запущен: `npm run dev:kpi-report-service` в back/.
// Без бэка: передать файл со схемой через ORVAL_INPUT=<путь к json> pnpm generate
// (схему отдаёт и прод: https://api.kpi-service.april-app.ru/docs/api-json).
const baseurl =
    process.env.ORVAL_INPUT ?? `http://localhost:3003/docs/api-json`;
export default {
    api: {
        input: baseurl,
        output: {
            target: 'src/generated/api.ts',
            client: 'axios',
            prettier: true,
            mode: 'tags-split',
            schemas: 'src/generated/model',

            override: {
                mutator: {
                    path: './src/lib/kpi-report-service-api.ts',
                    name: 'customAxios',
                },
            },
        },
    },
};
