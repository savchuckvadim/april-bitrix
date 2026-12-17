// Только типы фичи: утилита чистая, UI и стор фичи ей не нужны.
import type {
    PortalViewSaveBody,
    PortalViewSettings,
} from '@/modules/feature/portal-view';
import { eventLabelKey, planLabelKey } from '@/modules/shared/lib/indicator-labels';
import {
    KPI_COMMERCE_CLIENT_TYPE_CODES,
    KPI_TAG_INDICATOR_CODE,
    kpiTagIndicatorColumnCodes,
    type KpiTagIndicatorCode,
} from '@/modules/shared/lib/kpi-tag-indicator-codes.util';
import { sameSet } from './report-settings-compare';

/**
 * Часть формы «Показатели» про колонки автоматических признаков: «Взято в
 * работу» (всего, бюджет, коммерсы) и «На решение». Повторяет модель бэка:
 * два переключателя портала и типы клиента, которые «Взято в работу»
 * считает коммерцией (пусто — все четыре).
 */
export interface ReportSettingsTagIndicatorsForm {
    takenToWorkEnabled: boolean;
    takenToWorkCommerceTypes: string[];
    sentToDecisionEnabled: boolean;
}

/** Часть формы из сохранённых настроек (копии — стор не мутируется). */
export const tagIndicatorsFormFromView = (
    view: PortalViewSettings,
): ReportSettingsTagIndicatorsForm => ({
    takenToWorkEnabled: view.takenToWorkEnabled,
    takenToWorkCommerceTypes: [...view.takenToWorkCommerceTypes],
    sentToDecisionEnabled: view.sentToDecisionEnabled,
});

export const setTakenToWorkEnabled = <F extends ReportSettingsTagIndicatorsForm>(
    form: F,
    takenToWorkEnabled: boolean,
): F => ({ ...form, takenToWorkEnabled });

export const setSentToDecisionEnabled = <F extends ReportSettingsTagIndicatorsForm>(
    form: F,
    sentToDecisionEnabled: boolean,
): F => ({ ...form, sentToDecisionEnabled });

/**
 * Тип клиента в «коммерсах» «Взято в работу»: отметить или снять. Снять
 * последний нельзя — пустой набор бэк понимает как «все четыре», и
 * галочки показывали бы не то, что считается.
 */
export const setCommerceType = <F extends ReportSettingsTagIndicatorsForm>(
    form: F,
    code: string,
    on: boolean,
): F => {
    const rest = form.takenToWorkCommerceTypes.filter(item => item !== code);
    if (!on && rest.length === 0) return form;
    const next = on ? [...rest, code] : rest;
    return {
        ...form,
        takenToWorkCommerceTypes: KPI_COMMERCE_CLIENT_TYPE_CODES.filter(item =>
            next.includes(item),
        ),
    };
};

/** Изменения для тела сохранения — только отличающееся от сохранённого. */
export const tagIndicatorsChanges = (
    view: PortalViewSettings,
    form: ReportSettingsTagIndicatorsForm,
): PortalViewSaveBody => {
    const body: PortalViewSaveBody = {};
    if (view.takenToWorkEnabled !== form.takenToWorkEnabled) {
        body.takenToWorkEnabled = form.takenToWorkEnabled;
    }
    if (!sameSet(view.takenToWorkCommerceTypes, form.takenToWorkCommerceTypes)) {
        body.takenToWorkCommerceTypes = [...form.takenToWorkCommerceTypes];
    }
    if (view.sentToDecisionEnabled !== form.sentToDecisionEnabled) {
        body.sentToDecisionEnabled = form.sentToDecisionEnabled;
    }
    return body;
};

/** Ключи своих названий колонок признака и колонки его плана. */
const labelKeysOf = (code: KpiTagIndicatorCode): string[] => [
    ...kpiTagIndicatorColumnCodes(code).map(eventLabelKey),
    planLabelKey(code),
];

const TAKEN_TO_WORK_LABEL_KEYS: ReadonlySet<string> = new Set(
    labelKeysOf(KPI_TAG_INDICATOR_CODE.takenToWork),
);
const SENT_TO_DECISION_LABEL_KEYS: ReadonlySet<string> = new Set(
    labelKeysOf(KPI_TAG_INDICATOR_CODE.sentToDecision),
);

/**
 * Своё название колонки признака (или её плана) при флагах формы: true —
 * колонка есть, false — выключена, null — ключ не про колонки признаков.
 */
export const tagIndicatorLabelInScope = (
    form: ReportSettingsTagIndicatorsForm,
    key: string,
): boolean | null => {
    if (TAKEN_TO_WORK_LABEL_KEYS.has(key)) return form.takenToWorkEnabled;
    if (SENT_TO_DECISION_LABEL_KEYS.has(key)) return form.sentToDecisionEnabled;
    return null;
};
