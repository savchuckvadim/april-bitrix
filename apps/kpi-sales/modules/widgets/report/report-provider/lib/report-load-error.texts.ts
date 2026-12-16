import type { FailedReportSource } from '@/modules/feature/report-flow/lib/report-source-status.util';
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
    /** Упал «Пересчитать» показанного периода: «Не удалось пересчитать: события». */
    recalculatePrefix: 'Не удалось пересчитать:',
    /** Хвост плашки, когда на экране прежний расчёт того же периода. */
    keptDataSuffix: 'показан прежний расчёт',
} as const;

/** Название источника в плашке. */
export const REPORT_SOURCE_LABEL: Readonly<Record<ReportFlowKind, string>> = {
    report: 'события',
    calling: 'статистика звонков',
};

/**
 * Текст плашки: «Не удалось загрузить: события и статистика звонков.».
 * Если у всех упавших на экране прежний расчёт того же периода (упал
 * «Пересчитать») — «Не удалось пересчитать: события — показан прежний
 * расчёт.».
 */
export const formatReportLoadNotice = (
    failed: readonly FailedReportSource[],
): string => {
    const names = failed
        .map(item => REPORT_SOURCE_LABEL[item.source])
        .join(' и ');
    const keepsData = failed.length > 0 && failed.every(item => item.keepsData);
    return keepsData
        ? `${REPORT_LOAD_ERROR_TEXT.recalculatePrefix} ${names} — ${REPORT_LOAD_ERROR_TEXT.keptDataSuffix}.`
        : `${REPORT_LOAD_ERROR_TEXT.noticePrefix} ${names}.`;
};
