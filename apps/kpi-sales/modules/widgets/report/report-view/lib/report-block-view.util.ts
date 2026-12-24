import type { ReportSourceStatus } from '@/modules/feature/report-flow';

/**
 * Что показывает блок тела отчёта:
 * - pending — цифр ещё нет (считаются, запрос запланирован или не уходил):
 *   «считаем…», ноль показывать нельзя;
 * - failed — запрос упал: «не загрузилось», повтор — «Повторить» над отчётом;
 * - empty — ответ пришёл, а строк нет: «нет данных»;
 * - data — цифры (в том числе предварительные — с подписью в шапке).
 */
export type ReportBlockView = 'pending' | 'failed' | 'empty' | 'data';

/** Вид блока по готовности его источника и наличию строк. */
export const resolveReportBlockView = (
    status: ReportSourceStatus,
    hasData: boolean,
): ReportBlockView => {
    if (status !== 'ready') return status;
    return hasData ? 'data' : 'empty';
};
