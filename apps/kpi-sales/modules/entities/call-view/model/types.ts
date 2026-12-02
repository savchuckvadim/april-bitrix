/**
 * Вид разбора звонка на портале (настройки «Вид разбора звонка» страницы
 * «Настройки отчёта»). Скрытое сервер сам убирает из ответа страницы звонка
 * и списка «Разборы звонков», а полем `view` сообщает фронту, что скрыто.
 *
 * Клиент API этих полей ещё не знает — типы написаны руками по контракту бэка
 * (kpi-report-sales `call-view/dto/call-view.dto.ts`,
 * `portal-view/dto/portal-view-call-view.dto.ts`). После перегенерации
 * клиента их можно заменить сгенерированными.
 */

/** Раскладка страницы звонка: полный разбор или разбор «от цели». */
export const CALL_VIEW_MODES = ['full', 'goal'] as const;
export type CallViewMode = (typeof CALL_VIEW_MODES)[number];

/** Кому отдаются рекомендации разбора: всем, только руководителям, никому. */
export const CALL_VIEW_RECOMMENDATIONS = ['all', 'leaders', 'none'] as const;
export type CallViewRecommendations = (typeof CALL_VIEW_RECOMMENDATIONS)[number];

/** Настройки вида разбора портала (`view.callView` ручки portal-view). */
export interface CallViewSettings {
    mode: CallViewMode;
    /** Числовые оценки разбора скрыты. */
    hideScores: boolean;
    /** Общий разбор по разделам разговора скрыт. */
    hideBase: boolean;
    /** Чек-листы «Хвост» и «5К» (и сверка с отчётом менеджера) скрыты. */
    hideChecklists: boolean;
    recommendations: CallViewRecommendations;
    /** Число в сводке проверки по методике: «выполнено N из M», счёт связок. */
    summaryNumber: boolean;
}

/**
 * Вид разбора в ответе страницы звонка и списка (`view`): настройки портала
 * и решение по рекомендациям для этого зрителя.
 */
export interface CallView extends CallViewSettings {
    /** Рекомендации отданы этому зрителю. */
    recommendationsShown: boolean;
}
