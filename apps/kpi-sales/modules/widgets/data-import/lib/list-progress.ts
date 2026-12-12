import {
    clampPercent,
    DATA_IMPORT_TEXT,
    formatImportCount,
    type DataImportListItem,
} from '@/modules/entities/data-import';

const T = DATA_IMPORT_TEXT.write;

/**
 * Ход загрузки в строке списка: процент записи или отката и счётчики
 * компаний («45% · создано 30, дописано 5, пропущено 3, ошибки 2»). Запись не
 * запускали — прочерк; нулевые счётчики не пишем.
 */
export const listProgressText = (
    item: Pick<DataImportListItem, 'percent' | 'created' | 'merged' | 'skipped' | 'failed'>,
): string => {
    const counters = [
        [T.created, item.created],
        [T.merged, item.merged],
        [T.skipped, item.skipped],
        [T.failed, item.failed],
    ] as const;
    const parts = counters
        .filter(([, value]) => value > 0)
        .map(([label, value]) => `${label.toLowerCase()} ${formatImportCount(value)}`);
    if (item.percent === null && parts.length === 0) return '—';
    const percent = item.percent === null ? null : `${clampPercent(item.percent)}%`;
    return [percent, parts.join(', ')].filter(Boolean).join(' · ');
};
