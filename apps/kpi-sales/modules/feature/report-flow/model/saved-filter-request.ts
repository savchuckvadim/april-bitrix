import type { SavedReportFilterDto } from '@workspace/nest-kpi-report-sales-api';
import { ReportFilterHelper } from '@/modules/entities/report/lib/api/filter-helper';

/**
 * Запрос сохранённого фильтра, ушедший заранее — вместе со структурой
 * отделов, а не после неё. Самому запросу структура не нужна (только домен
 * и пользователь), она нужна лишь при применении фильтра (выбор
 * сотрудников), поэтому раньше цепочка зря ждала её ответа.
 *
 * Один запрос на «домен + пользователь»; забирается один раз: следующее
 * применение (переход из «Разборов звонков» в отчёт) спросит фильтр заново,
 * а не возьмёт ответ минутной давности.
 */
type SavedFilterLoad = () => Promise<SavedReportFilterDto | null>;

const helper = new ReportFilterHelper();
const pending = new Map<string, Promise<SavedReportFilterDto | null>>();

const keyOf = (domain: string, userId: number): string => `${domain}|${userId}`;

/**
 * Отправить запрос сохранённого фильтра сейчас. Прежний незабранный запрос
 * того же пользователя заменяется свежим (новая загрузка структуры).
 */
export const startSavedFilterRequest = (
    domain: string,
    userId: number,
    load: SavedFilterLoad = () => helper.getSaved(domain, userId),
): void => {
    // Синхронный сбой загрузчика — тот же отказ промиса, что и сетевой.
    const request = new Promise<SavedReportFilterDto | null>(resolve =>
        resolve(load()),
    );
    // Ответ могут так и не забрать (структура не загрузилась) — без
    // обработчика отказ всплыл бы как необработанная ошибка.
    request.catch(() => undefined);
    pending.set(keyOf(domain, userId), request);
};

/**
 * Сохранённый фильтр для применения: уже ушедший заранее запрос, а если
 * его нет — новый. Ошибка запроса — как раньше, у вызывающего.
 */
export const takeSavedFilter = (
    domain: string,
    userId: number,
    load: SavedFilterLoad = () => helper.getSaved(domain, userId),
): Promise<SavedReportFilterDto | null> => {
    const key = keyOf(domain, userId);
    const request = pending.get(key);
    if (!request) return load();
    pending.delete(key);
    return request;
};

/**
 * Забыть незабранные запросы. Зовётся, когда цепочка отчёта отложена
 * (структура пришла вне страниц отчёта): ранний ответ к применению устареет
 * или окажется отказом сети, поэтому возврат в отчёт спросит фильтр заново.
 */
export const discardSavedFilterRequests = (): void => pending.clear();
