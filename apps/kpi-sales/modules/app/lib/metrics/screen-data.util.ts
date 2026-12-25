import { REPORT_DATA_NEEDS } from '@/modules/feature/report-flow/lib/report-data-needs.util';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';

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

/** Вкладки со своими запросами: отчёт их источники не блокирует. */
const OWN_DATA: Partial<Record<EReportType, FirstLoadData>> = {
    [EReportType.DIGEST]: FIRST_LOAD_DATA.digest,
    [EReportType.FINANCE]: FIRST_LOAD_DATA.finance,
    [EReportType.AI]: FIRST_LOAD_DATA.ai,
};

/**
 * Без каких источников на вкладке нет цифр. Главный источник — тот, что
 * держит заставку всей вкладки (REPORT_DATA_NEEDS): на «Все» это события,
 * звонки без них не видны. «Объединённый» сверх того сам ждёт оба.
 */
const screenSources = (page: EReportType): readonly FirstLoadData[] => {
    if (page === EReportType.MERGED) {
        return [FIRST_LOAD_DATA.report, FIRST_LOAD_DATA.calling];
    }
    const main = REPORT_DATA_NEEDS[page]?.blocking ?? OWN_DATA[page];
    return main ? [main] : [];
};

/** Нужен ли источник вкладке. */
export const screenNeeds = (page: EReportType, data: FirstLoadData): boolean =>
    screenSources(page).includes(data);

/** Есть ли на вкладке цифры при пришедших источниках. */
export const isScreenShown = (
    page: EReportType,
    arrived: { has(data: FirstLoadData): boolean },
): boolean => {
    const sources = screenSources(page);
    return sources.length > 0 && sources.every(data => arrived.has(data));
};
