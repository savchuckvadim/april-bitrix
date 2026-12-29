/**
 * Адреса бэкендов отчёта сервисного отдела. NEXT_PUBLIC_* инлайнится в бандл
 * на сборке (APP_CFG в .github/workflows/deploy-front-prod.yml), поэтому
 * обращаться к переменным можно только полным именем, без перебора ключей.
 */

/** Отчёт KPI, сделки, отчёт по сотруднику, уведомления и сокет. */
export const KPI_SERVICE_API_URL =
    process.env.NEXT_PUBLIC_KPI_SERVICE_API_URL || 'http://localhost:3003/';

/** Структура отделов и статистика звонков. */
export const KPI_SALES_API_URL =
    process.env.NEXT_PUBLIC_KPI_SALES_API_URL || 'http://localhost:3000/';

/** Импорт СКАП (кнопка `@workspace/skap` в шапке отчёта). */
export const EVENT_SERVICE_API_URL =
    process.env.NEXT_PUBLIC_EVENT_SERVICE_API_URL || 'http://localhost:3006/';
