# @workspace/nest-kpi-report-service-api

Orval-клиент для бэкенда `back/apps/kpi-report-service` (NestJS, локальный порт **3003**) —
отчёт сервисного отдела. Потребитель — `apps/kpi-service`.

## Генерация

Бэкенд должен быть запущен локально — orval читает живую OpenAPI-спеку:

```bash
# в back/ (зависимости там ставятся через npm)
npm run dev:kpi-report-service  # http://localhost:3003 (swagger: /docs/api, json: /docs/api-json)

# в этом пакете
pnpm generate
```

Без поднятого бэка — передать файл со схемой (её отдаёт и прод):

```bash
curl https://api.kpi-service.april-app.ru/docs/api-json -o out.json
ORVAL_INPUT=/abs/path/out.json pnpm generate
```

Заголовок схемы на проде — «kpi-report-sales API»: перед генерацией заменить в файле
`info.title` на `kpi-report-service API`, иначе он попадёт в шапки всех файлов.

Баррель `src/generated/index.ts` пересобирается скриптом после orval
(`scripts/build-generated-index.mjs`), руками его не трогать.

## Использование

Только внутри `lib/api/*-helper.ts` слайсов приложения. Base URL настраивается один раз
в ApiProvider приложения из `NEXT_PUBLIC_KPI_SERVICE_API_URL`.

Prod URL — `https://api.kpi-service.april-app.ru/`.

Клиенты: `getOrkReport()` (KPI, сделки, отчёт по сотруднику), `getTelegram()`.
