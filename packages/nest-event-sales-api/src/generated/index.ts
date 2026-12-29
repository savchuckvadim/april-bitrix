// Hand-maintained barrel of generated tag clients (orval `tags-split` does not
// emit a root index). Add new tag re-exports here as endpoints are wired up on
// the frontend. Schemas are re-exported separately via ./model.

// Основной flow (POST /api/event-sales/flow)
export * from './event-sales/event-sales';
// Поддерживающие эндпоинты: deals, new-task/init, pres/tmc-deals, history, result/count
export * from './event-sales-support/event-sales-support';
// Отдел продаж портала (POST /api/bitrix/department/sales и др.)
export * from './bitrix-domain-department/bitrix-domain-department';
// Записи звонков по компании (POST /api/event-sales-bx-records/company)
export * from './event-sales-bx-records/event-sales-bx-records';
// Поиск дублей клиента (POST /api/duplicates/search, /details, карта ИНН-полей)
export * from './duplicates/duplicates';
// Карточка заявки/лида (GET /api/lead-request/card/{leadId}, POST /update)
export * from './event-sales-lead-request/event-sales-lead-request';
// Sales-хуки (lead-to-work, duplicate-check и др.: /run + операции)
export * from './sales-hooks/sales-hooks';
// Настройки приложения на домене (замена хардкода domain-config)
export * from './event-sales-app-settings/event-sales-app-settings';
// Портальный каталог анкет (GET /api/questionnaires, /version)
export * from './event-sales-questionnaires/event-sales-questionnaires';
// Бейджики комментария и названия события (GET /api/badges, /version)
export * from './event-sales-badges/event-sales-badges';

// Доступны после generate, подключать по мере необходимости:
// export * from './bitrix-domain-team/bitrix-domain-team';
// export * from './deal-audit/deal-audit';
// export * from './duplicate-report/duplicate-report';
// export * from './event-sales-cold-hook/event-sales-cold-hook';
// export * from './event-sales-lead-hook/event-sales-lead-hook';
// export * from './health/health';
// export * from './metrics/metrics';
// export * from './telegram/telegram';
// Слепок портала (POST /api/front/portal) — раньше его отдавал Laravel
export * from './front-portal/front-portal';
