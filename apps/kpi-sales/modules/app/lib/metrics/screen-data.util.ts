import { FIRST_LOAD_PAGE, type FirstLoadPage } from '@workspace/app-metrics';

/** Источники цифр вкладок отчёта. */
export const FIRST_LOAD_DATA = {
    report: 'report',
    calling: 'calling',
    digest: 'digest',
    finance: 'finance',
    ai: 'ai',
} as const;

export type FirstLoadData =
    (typeof FIRST_LOAD_DATA)[keyof typeof FIRST_LOAD_DATA];

const { report, calling, digest, finance, ai } = FIRST_LOAD_DATA;

const SCREEN_DATA: Partial<Record<FirstLoadPage, readonly FirstLoadData[]>> = {
    [FIRST_LOAD_PAGE.all]: [report, calling],
    [FIRST_LOAD_PAGE.events]: [report],
    [FIRST_LOAD_PAGE.callings]: [calling],
    [FIRST_LOAD_PAGE.merged]: [report, calling],
    [FIRST_LOAD_PAGE.digest]: [digest],
    [FIRST_LOAD_PAGE.finance]: [finance],
    [FIRST_LOAD_PAGE.ai]: [ai],
};

/** Нужен ли источник вкладке. */
export const screenNeeds = (
    page: FirstLoadPage,
    data: FirstLoadData,
): boolean => SCREEN_DATA[page]?.includes(data) ?? false;

/**
 * Есть ли на вкладке цифры при пришедших источниках — по правилам самого
 * отчёта: «Объединённый» ждёт оба источника, а на «Все» звонки видны только
 * после ответа по событиям (до него стоит заставка).
 */
export const isScreenShown = (
    page: FirstLoadPage,
    arrived: { has(data: FirstLoadData): boolean },
    isReportAnswered: boolean,
): boolean => {
    if (page === FIRST_LOAD_PAGE.merged) {
        return arrived.has(report) && arrived.has(calling);
    }
    if (page === FIRST_LOAD_PAGE.all) {
        return arrived.has(report) || (arrived.has(calling) && isReportAnswered);
    }
    return SCREEN_DATA[page]?.some(data => arrived.has(data)) ?? false;
};
