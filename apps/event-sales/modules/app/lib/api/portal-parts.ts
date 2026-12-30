import { PortalPartName } from '@workspace/nest-event-sales-api';
import type { Portal } from '@workspace/pbx';

/**
 * Полнота списка проверяется компилятором: новый ключ в типе `Portal` без
 * строки здесь — ошибка сборки. Без этой проверки код читал бы часть, которой
 * нет в ответе, и молча не писал поле в CRM.
 */
const PART_BY_PORTAL_KEY = {
    bitrixDeal: PortalPartName.bitrixDeal,
    company: PortalPartName.company,
    contact: PortalPartName.contact,
    lead: PortalPartName.lead,
    bitrixLists: PortalPartName.bitrixLists,
    bitrixCallingTasksGroup: PortalPartName.bitrixCallingTasksGroup,
} satisfies Record<keyof Portal, PortalPartName>;

/**
 * Части портала, которые запрашивают «Звонки». Смарты, отделы, RPA и повтор
 * сделки списком (`deals`) приложение не читает: это больше половины полной
 * модели, и она растёт с каждым новым процессом на портале.
 *
 * Изменился список — поднять `PORTAL_CACHE_VERSION` в пакете pbx: иначе до
 * суток читается сохранённый слепок без новой части.
 */
export const EVENT_SALES_PORTAL_PARTS: PortalPartName[] =
    Object.values(PART_BY_PORTAL_KEY);
