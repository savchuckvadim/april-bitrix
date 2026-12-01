import type { CallView, CallViewSettings } from '../model/types';

/**
 * Настройки по умолчанию — как было до вида разбора: раскладка полная,
 * ничего не скрыто, рекомендации всем, число в сводке методики есть.
 */
export const CALL_VIEW_SETTINGS_DEFAULTS: Readonly<CallViewSettings> = {
    mode: 'full',
    hideScores: false,
    hideBase: false,
    hideChecklists: false,
    recommendations: 'all',
    summaryNumber: true,
};

/**
 * Вид разбора, когда сервер его не прислал (старый бэкенд) или прислал
 * криво: страница и список ведут себя как раньше.
 */
export const CALL_VIEW_DEFAULTS: Readonly<CallView> = {
    ...CALL_VIEW_SETTINGS_DEFAULTS,
    recommendationsShown: true,
};
