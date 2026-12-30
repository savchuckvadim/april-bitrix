/**
 * Адреса бэков. `NEXT_PUBLIC_*` подставляются при сборке, но в сборку прода
 * они сейчас не передаются — поэтому у прода здесь запасной адрес, а не
 * localhost из клиентских пакетов.
 */
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const EVENT_SERVICE_PROD_URL = 'https://api.event-service.april-app.ru/';
const EVENT_SALES_PROD_URL = 'https://api.event-sales.april-app.ru/';
const EVENT_SALES_DEV_URL = 'http://localhost:3005/';

/** Пустая строка — остаётся адрес для разработки из самого клиента. */
export const EVENT_SERVICE_API_URL =
    process.env.NEXT_PUBLIC_EVENT_SERVICE_API_URL ||
    (IS_PRODUCTION ? EVENT_SERVICE_PROD_URL : '');

export const EVENT_SALES_API_URL =
    process.env.NEXT_PUBLIC_EVENT_SALES_API_URL ||
    (IS_PRODUCTION ? EVENT_SALES_PROD_URL : EVENT_SALES_DEV_URL);
