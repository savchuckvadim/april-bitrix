import type { ReportFlowKind } from '@/modules/feature/report-flow/model/report-queue.util';

/** Тексты ошибки загрузки отчёта: по-русски, без кодов и текста сервера. */
export const REPORT_LOAD_ERROR_TEXT = {
    title: 'Не удалось рассчитать отчёт',
    description:
        'Попробуйте ещё раз. Если ошибка повторится — сузьте период или ' +
        'напишите в поддержку.',
    retry: 'Повторить',
    /** Начало плашки над отчётом: «Не удалось загрузить: статистика звонков». */
    noticePrefix: 'Не удалось загрузить:',
} as const;

/** Название источника в плашке. */
export const REPORT_SOURCE_LABEL: Readonly<Record<ReportFlowKind, string>> = {
    report: 'события',
    calling: 'статистика звонков',
};

/** «события и статистика звонков». */
export const formatFailedSources = (sources: readonly ReportFlowKind[]): string =>
    sources.map(source => REPORT_SOURCE_LABEL[source]).join(' и ');
