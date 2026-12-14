/** Чем бэкенд ходит в портал (`bitrix_auth_mode`) — по-русски. */
export const AUTH_MODE_TITLE: Record<string, string> = {
    webhook: 'вебхук портала',
    app: 'токен приложения',
    auto: 'автоматически (приложение, если установлено)',
};

/** Виджеты приложения April (коды реестра app_widgets) — по-русски. */
export const WIDGET_TITLE: Record<string, string> = {
    'event-sales': 'Звонки (ОП)',
    konstructor: 'Конструктор КП',
    'report-sales': 'Отчёт ОП KPI',
    'event-service': 'Звонки (сервис)',
    'konstructor-service': 'Конструктор КП (сервис)',
    'report-service': 'Отчёт КЦ KPI',
};

/** Режимы, на которые можно переключить портал (`PUT auth-mode`). */
export const SWITCHABLE_AUTH_MODES = ['app', 'webhook'] as const;

/** Все режимы, чем бэкенд ходит в портал. */
export const AUTH_MODES = ['webhook', 'app', 'auto'] as const;

/** Шаги проверки готовности к OAuth. */
export const AUTH_CHECK_STEPS = ['install', 'token', 'scopes', 'portal_model', 'webhook'] as const;

/** Итог одного шага проверки. */
export const AUTH_CHECK_STATUSES = ['ok', 'fail', 'warn'] as const;

/** Статус шага — подпись и цвет значка. */
export const AUTH_CHECK_STATUS_VIEW = {
    ok: { title: 'готово', color: 'green' },
    warn: { title: 'внимание', color: 'warning' },
    fail: { title: 'не готово', color: 'danger' },
} as const;
