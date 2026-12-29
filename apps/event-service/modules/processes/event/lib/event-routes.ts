import { ROUTE_EVENT } from '@/modules/processes/routes/types/router-type';

/** Шаг процесса (`event.currentPage`) → адрес страницы Next. */
export const EVENT_ROUTE_PATH: Record<ROUTE_EVENT, string> = {
    [ROUTE_EVENT.LIST]: '/',
    [ROUTE_EVENT.ITEM]: '/item',
    [ROUTE_EVENT.FINISH]: '/finish',
};
