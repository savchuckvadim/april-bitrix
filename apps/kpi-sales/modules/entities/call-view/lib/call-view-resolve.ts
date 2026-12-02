/**
 * Сырое поле вида разбора из ответа бэка → безопасный вид. Поля нет (старый
 * бэкенд), оно не объект или в нём поле неверного типа — берётся значение по
 * умолчанию, то есть поведение «как раньше». Чистые функции.
 */
import {
    CALL_VIEW_MODES,
    CALL_VIEW_RECOMMENDATIONS,
    type CallView,
    type CallViewMode,
    type CallViewRecommendations,
    type CallViewSettings,
} from '../model/types';
import { CALL_VIEW_DEFAULTS, CALL_VIEW_SETTINGS_DEFAULTS } from './call-view.const';

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

export const isCallViewMode = (value: unknown): value is CallViewMode =>
    typeof value === 'string' && (CALL_VIEW_MODES as readonly string[]).includes(value);

export const isCallViewRecommendations = (
    value: unknown,
): value is CallViewRecommendations =>
    typeof value === 'string' &&
    (CALL_VIEW_RECOMMENDATIONS as readonly string[]).includes(value);

/** Флаг — только настоящий boolean, иначе значение по умолчанию. */
const flag = (value: unknown, fallback: boolean): boolean =>
    typeof value === 'boolean' ? value : fallback;

const settingsOf = (raw: UnknownRecord): CallViewSettings => {
    const defaults = CALL_VIEW_SETTINGS_DEFAULTS;
    return {
        mode: isCallViewMode(raw.mode) ? raw.mode : defaults.mode,
        hideScores: flag(raw.hideScores, defaults.hideScores),
        hideBase: flag(raw.hideBase, defaults.hideBase),
        hideChecklists: flag(raw.hideChecklists, defaults.hideChecklists),
        recommendations: isCallViewRecommendations(raw.recommendations)
            ? raw.recommendations
            : defaults.recommendations,
        summaryNumber: flag(raw.summaryNumber, defaults.summaryNumber),
    };
};

/**
 * Настройки вида разбора портала (`view.callView` ручки portal-view). Не
 * объект — null: сервер настроек вида разбора ещё не знает.
 */
export const resolveCallViewSettings = (raw: unknown): CallViewSettings | null =>
    isRecord(raw) ? settingsOf(raw) : null;

/**
 * Вид разбора из ответа страницы звонка или списка (`view`). Нет поля или
 * оно битое — вид «как раньше» (ничего не скрыто).
 */
export function resolveCallView(raw: unknown): CallView {
    if (!isRecord(raw)) return { ...CALL_VIEW_DEFAULTS };
    return {
        ...settingsOf(raw),
        recommendationsShown: flag(
            raw.recommendationsShown,
            CALL_VIEW_DEFAULTS.recommendationsShown,
        ),
    };
}
