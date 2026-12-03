import type { EnqueueDeliverySummary } from '@/modules/processes/event-outbox/model/OutboxThunk';

/**
 * Отчёт передан на исполнение: бэк принял операцию, браузер исполнил её
 * прямо в Битриксе (целиком или нет) либо конверт лёг в хранилище и
 * доедет дренажем. Черновики, уехавшие в payload, потреблены. Отказ бэка
 * (4xx) — не передача: отчёт повторяет человек кнопкой «Повторить».
 */
export const isReportHandedOver = (summary: EnqueueDeliverySummary): boolean =>
    summary.status === 'accepted' ||
    summary.status === 'executed-direct' ||
    summary.status === 'direct-incomplete' ||
    (summary.persisted && summary.status !== 'rejected');

/**
 * Ответы отчёта о презентации ушли: пометку «отправлено», поставленную
 * при записи конверта (markSent), оставить — следующая форма начнёт с
 * чистой. Нет — снять (markUnsent): отказ, конверт не записан при лежащей
 * сети или прямое исполнение НЕ целиком. В последнем форма сознательно
 * остаётся как есть — заполненный отчёт единственное, с чем менеджеру
 * сверять карточку, и ответы живут столько же, сколько комментарий.
 */
export const isPresentationReportSent = (
    summary: EnqueueDeliverySummary,
): boolean =>
    summary.status !== 'direct-incomplete' && isReportHandedOver(summary);
