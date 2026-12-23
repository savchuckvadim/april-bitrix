/**
 * Подвкладки дайджеста — по одной на виджет (вкладку «Всё» убрали 18.12:
 * дайджест грузится по частям, первая вкладка показывается сразу).
 * Подвкладка живёт в URL (`?dt=`), чтобы на неё можно было сослаться;
 * переход на вкладку отчёта — `?tab=digest`.
 */
export const DIGEST_TABS = [
    { key: 'hours', label: 'По часам' },
    { key: 'employees', label: 'Сотрудники' },
    { key: 'rating', label: 'Рейтинг' },
    { key: 'plan', label: 'План дня' },
    { key: 'presentations', label: 'Презентации' },
    { key: 'sales', label: 'Продажи' },
    { key: 'feed', label: 'Лента' },
] as const;

export type DigestTabKey = (typeof DIGEST_TABS)[number]['key'];

/** Подвкладка по умолчанию: её данные (основа дня) готовы в первом же ответе. */
export const DEFAULT_DIGEST_TAB: DigestTabKey = 'hours';

/** Параметр URL подвкладки дайджеста. */
export const DIGEST_TAB_PARAM = 'dt';

const TAB_KEYS = new Set<string>(DIGEST_TABS.map(tab => tab.key));

/** Подвкладка из URL; нет параметра, мусор или старое `?dt=all` — «По часам». */
export const parseDigestTab = (value: string | null | undefined): DigestTabKey =>
    value && TAB_KEYS.has(value) ? (value as DigestTabKey) : DEFAULT_DIGEST_TAB;

/**
 * Поисковая строка с новой подвкладкой (остальные параметры сохраняются);
 * подвкладка по умолчанию — без параметра.
 */
export const withDigestTab = (search: string, tab: DigestTabKey): string => {
    const params = new URLSearchParams(search);
    if (tab === DEFAULT_DIGEST_TAB) params.delete(DIGEST_TAB_PARAM);
    else params.set(DIGEST_TAB_PARAM, tab);
    const query = params.toString();
    return query ? `?${query}` : '';
};
