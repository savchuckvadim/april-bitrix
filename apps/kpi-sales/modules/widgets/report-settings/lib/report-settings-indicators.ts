// Только типы фичи и прямой путь к константе: утилита чистая, барель фичи
// (хуки, стор, UI) ей не нужен.
import type {
    PortalViewIndicator,
    PortalViewSaveBody,
    PortalViewSettings,
} from '@/modules/feature/portal-view';
import { PORTAL_VIEW_LABEL_MAX_LENGTH } from '@/modules/feature/portal-view/consts/portal-view.consts';
import { eventLabelKey } from '@/modules/shared/lib/indicator-labels';
import { DUE_KPI_CODES } from '@/modules/shared/lib/merged-actions.util';
import { DECISION_CALL_LABEL_KEYS } from '../consts/report-settings-decision-calls.consts';
import { sameRecord, sameSet } from './report-settings-compare';

/**
 * Часть формы раздела «Показатели»: свои названия показателей, показатели
 * «К исполнению» и колонки планов. Повторяет модель бэка: `labels` — свои
 * названия по ключу показателя (`ev:`/`call:`/`plan:`), `dueEnabled` —
 * колонки «К исполнению» в таблице событий, `decisionCallsEnabled` —
 * отдельные колонки звонков по решению, флаги — колонки планов на вкладках, `planColumnsHidden` — коды плановых показателей без колонки.
 */
export interface ReportSettingsIndicatorsForm {
    /** Свои названия, как набраны в полях; пустое поле — ключа нет. */
    labels: Record<string, string>;
    /** Показатели «К исполнению» включены на портале. */
    dueEnabled: boolean;
    /** Звонки по решению отдельными колонками включены на портале. */
    decisionCallsEnabled: boolean;
    plansEvents: boolean;
    plansMerged: boolean;
    plansCallings: boolean;
    /** Коды плановых показателей, чью колонку не выводить. */
    planColumnsHidden: string[];
}

/** Переключатели колонок планов — в порядке показа на странице. */
export const PLAN_COLUMNS_SWITCHES = [
    'plansEvents',
    'plansMerged',
    'plansCallings',
] as const satisfies readonly (keyof ReportSettingsIndicatorsForm)[];

export type PlanColumnsSwitch = (typeof PLAN_COLUMNS_SWITCHES)[number];

/** Часть формы из сохранённых настроек (копии — стор не мутируется). */
export const indicatorsFormFromView = (
    view: PortalViewSettings,
): ReportSettingsIndicatorsForm => ({
    labels: { ...view.labels },
    dueEnabled: view.dueEnabled,
    decisionCallsEnabled: view.decisionCallsEnabled,
    plansEvents: view.plansEvents,
    plansMerged: view.plansMerged,
    plansCallings: view.plansCallings,
    planColumnsHidden: [...view.planColumnsHidden],
});

/** Включить или выключить показатели «К исполнению» на портале. */
export const setDueEnabled = <F extends ReportSettingsIndicatorsForm>(
    form: F,
    dueEnabled: boolean,
): F => ({ ...form, dueEnabled });

/** Включить или выключить отдельные колонки звонков по решению на портале. */
export const setDecisionCallsEnabled = <F extends ReportSettingsIndicatorsForm>(
    form: F,
    decisionCallsEnabled: boolean,
): F => ({ ...form, decisionCallsEnabled });

const withoutKey = (
    labels: Readonly<Record<string, string>>,
    key: string,
): Record<string, string> =>
    Object.fromEntries(Object.entries(labels).filter(([item]) => item !== key));

/** Текст поля своего названия: как набрано; не задано — пустая строка. */
export const labelDraft = (form: ReportSettingsIndicatorsForm, key: string): string =>
    form.labels[key] ?? '';

/**
 * Набрать своё название: значение хранится как набрано (пробелы
 * убираются при сохранении), длиннее предела — обрезается, пустое
 * поле — своего названия нет.
 */
export const setLabel = <F extends ReportSettingsIndicatorsForm>(
    form: F,
    key: string,
    value: string,
): F => {
    const draft = value.slice(0, PORTAL_VIEW_LABEL_MAX_LENGTH);
    const labels =
        draft === '' ? withoutKey(form.labels, key) : { ...form.labels, [key]: draft };
    return { ...form, labels };
};

/** «Вернуть исходное»: своё название показателя убрано. */
export const resetLabel = <F extends ReportSettingsIndicatorsForm>(form: F, key: string): F => ({
    ...form,
    labels: withoutKey(form.labels, key),
});

export const setPlanColumnsSwitch = <F extends ReportSettingsIndicatorsForm>(
    form: F,
    flag: PlanColumnsSwitch,
    on: boolean,
): F => ({ ...form, [flag]: on });

/** Колонки планов включены хотя бы на одной вкладке. */
export const anyPlanColumnsSwitchOn = (form: ReportSettingsIndicatorsForm): boolean =>
    PLAN_COLUMNS_SWITCHES.some(flag => form[flag]);

/** Плановый показатель выводится колонкой (его кода нет в скрытых). */
export const isPlanColumnShown = (form: ReportSettingsIndicatorsForm, code: string): boolean =>
    !form.planColumnsHidden.includes(code);

export const setPlanColumnShown = <F extends ReportSettingsIndicatorsForm>(
    form: F,
    code: string,
    shown: boolean,
): F => {
    const rest = form.planColumnsHidden.filter(item => item !== code);
    return { ...form, planColumnsHidden: shown ? rest : [...rest, code] };
};

/** Ключи своих названий показателей «К исполнению» (`ev:<код>`). */
const DUE_LABEL_KEYS: ReadonlySet<string> = new Set(DUE_KPI_CODES.map(eventLabelKey));

/** Флаги формы, от которых зависит, есть ли показатель на портале. */
export type IndicatorSwitches = Pick<
    ReportSettingsIndicatorsForm,
    'dueEnabled' | 'decisionCallsEnabled'
>;

/** Ключ своего названия есть только при включённом флаге — и флаг выключен. */
const isSwitchedOff = (key: string, switches: IndicatorSwitches): boolean =>
    (!switches.dueEnabled && DUE_LABEL_KEYS.has(key)) ||
    (!switches.decisionCallsEnabled && DECISION_CALL_LABEL_KEYS.has(key));

/**
 * Свои названия к сохранению: пробелы по краям убраны, пустые и
 * пробельные — не названия. Только ключи каталога показателей портала:
 * чужой ключ (показатель убран с портала) бэк отклонил бы целиком, а в
 * форме его не видно и не исправить. Нет каталога — нечего сохранять.
 * При выключенных показателях «К исполнению» или звонках по решению их
 * ключи тоже не уходят: колонок на портале нет, а бэк без этих показателей
 * отклонил бы весь набор.
 */
export const labelsToSave = (
    labels: Readonly<Record<string, string>>,
    indicators: readonly PortalViewIndicator[],
    switches: IndicatorSwitches,
): Record<string, string> => {
    const known = new Set(indicators.map(indicator => indicator.key));
    return Object.fromEntries(
        Object.entries(labels).flatMap(([key, value]) => {
            const name = value.trim();
            const allowed = known.has(key) && !isSwitchedOff(key, switches);
            return name !== '' && allowed ? [[key, name] as const] : [];
        }),
    );
};

/**
 * Изменения раздела «Показатели» для тела сохранения — только то, что
 * отличается от сохранённого. Названия сравниваются после чистки
 * (labelsToSave, с флагами из формы по обе стороны) и уходят целиком: бэк
 * заменяет набор. Флаги «К исполнению» и звонков по решению уходят вместе с
 * названиями одним запросом.
 */
export const indicatorsChanges = (
    view: PortalViewSettings,
    form: ReportSettingsIndicatorsForm,
    indicators: readonly PortalViewIndicator[],
): PortalViewSaveBody => {
    const body: PortalViewSaveBody = {};
    const labels = labelsToSave(form.labels, indicators, form);
    if (!sameRecord(labelsToSave(view.labels, indicators, form), labels)) {
        body.labels = labels;
    }
    if (view.dueEnabled !== form.dueEnabled) body.dueEnabled = form.dueEnabled;
    if (view.decisionCallsEnabled !== form.decisionCallsEnabled) {
        body.decisionCallsEnabled = form.decisionCallsEnabled;
    }
    PLAN_COLUMNS_SWITCHES.forEach(flag => {
        if (view[flag] !== form[flag]) body[flag] = form[flag];
    });
    if (!sameSet(view.planColumnsHidden, form.planColumnsHidden)) {
        body.planColumnsHidden = [...form.planColumnsHidden];
    }
    return body;
};
