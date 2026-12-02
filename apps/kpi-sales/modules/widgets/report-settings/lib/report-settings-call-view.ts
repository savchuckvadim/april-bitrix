/**
 * Раздел «Вид разбора звонка» формы настроек: шесть настроек из ответа
 * portal-view, правка формы и тело сохранения — только изменённые поля.
 * Старый сервер настроек не знает (`callView` нет) — в форме null, в
 * сохранение ничего не уходит. Чистые функции.
 */
import {
    CALL_VIEW_MODES,
    CALL_VIEW_RECOMMENDATIONS,
    type CallViewSettings,
} from '@/modules/entities/call-view';
// Только типы фичи: утилита чистая.
import type { PortalViewSaveBody, PortalViewSettings } from '@/modules/feature/portal-view';
import { REPORT_SETTINGS_CALL_VIEW_TEXT as T } from '../consts/report-settings-call-view.texts';

/** Часть формы настроек: вид разбора; null — сервер этих настроек не знает. */
export interface ReportSettingsCallViewForm {
    callView: CallViewSettings | null;
}

/** Переключатели вида разбора (да/нет) — в порядке показа. */
export const CALL_VIEW_SWITCHES = [
    'hideScores',
    'hideBase',
    'hideChecklists',
    'summaryNumber',
] as const satisfies readonly (keyof CallViewSettings)[];
export type CallViewSwitch = (typeof CALL_VIEW_SWITCHES)[number];

export interface CallViewChoiceOption {
    value: string;
    label: string;
}

export const CALL_VIEW_MODE_OPTIONS: CallViewChoiceOption[] = CALL_VIEW_MODES.map(value => ({
    value,
    label: T.mode.options[value],
}));

export const CALL_VIEW_RECOMMENDATION_OPTIONS: CallViewChoiceOption[] =
    CALL_VIEW_RECOMMENDATIONS.map(value => ({
        value,
        label: T.recommendations.options[value],
    }));

/** Правка одного переключателя вида разбора. */
export function callViewSwitchPatch(
    flag: CallViewSwitch,
    checked: boolean,
): Partial<CallViewSettings> {
    switch (flag) {
        case 'hideScores':
            return { hideScores: checked };
        case 'hideBase':
            return { hideBase: checked };
        case 'hideChecklists':
            return { hideChecklists: checked };
        case 'summaryNumber':
            return { summaryNumber: checked };
    }
}

/** Вид разбора в форму (копия — стор не мутируется). */
export const callViewFormFromView = (view: PortalViewSettings): ReportSettingsCallViewForm => ({
    callView: view.callView ? { ...view.callView } : null,
});

/** Правка вида разбора; сервер настроек не знает — форма не меняется. */
export const setCallView = <F extends ReportSettingsCallViewForm>(
    form: F,
    patch: Partial<CallViewSettings>,
): F => (form.callView === null ? form : { ...form, callView: { ...form.callView, ...patch } });

/**
 * Изменённые поля вида разбора для сохранения: сервер меняет только
 * переданные, и чужая недавняя правка другого поля не затирается. Ничего не
 * менялось или сервер настроек не знает — пусто.
 */
export function callViewChanges(
    view: PortalViewSettings,
    form: ReportSettingsCallViewForm,
): Pick<PortalViewSaveBody, 'callView'> {
    const saved = view.callView;
    const next = form.callView;
    if (!saved || !next) return {};
    const changes: Partial<CallViewSettings> = {
        ...(saved.mode !== next.mode && { mode: next.mode }),
        ...(saved.hideScores !== next.hideScores && { hideScores: next.hideScores }),
        ...(saved.hideBase !== next.hideBase && { hideBase: next.hideBase }),
        ...(saved.hideChecklists !== next.hideChecklists && {
            hideChecklists: next.hideChecklists,
        }),
        ...(saved.recommendations !== next.recommendations && {
            recommendations: next.recommendations,
        }),
        ...(saved.summaryNumber !== next.summaryNumber && { summaryNumber: next.summaryNumber }),
    };
    return Object.keys(changes).length > 0 ? { callView: changes } : {};
}
