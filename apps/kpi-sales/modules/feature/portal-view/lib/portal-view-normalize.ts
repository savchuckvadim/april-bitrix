import { resolveCallViewSettings } from '@/modules/entities/call-view';
import { isReportTableHeaderMode } from '@/modules/feature/report-table-view/consts/report-table-view.consts';
import { defaultPortalViewSettings } from '../consts/portal-view.consts';
import type {
    PortalViewBadgeOption,
    PortalViewMethodology,
    PortalViewOptions,
    PortalViewResponse,
    PortalViewSettings,
    PortalViewTabOption,
} from '../model/types';
import {
    isRecord,
    nonEmptyString,
    recordList,
    stringList,
    type UnknownRecord,
} from './portal-view-guards';
import {
    normalizeBreakdownsOptions,
    normalizeBreakdownsView,
} from './portal-view-breakdowns-normalize';
import {
    normalizeIndicatorLabels,
    normalizeIndicators,
} from './portal-view-labels-normalize';

/**
 * Ответ бэка → безопасный `PortalViewResponse`. Ручки новые и могут отвечать
 * не всеми полями (или вовсе не быть выложены) — отсутствующее и неверного
 * типа заменяется значением по умолчанию: ничего не скрыто, графики есть,
 * набор бейджей по умолчанию, своих названий нет, колонки планов выключены,
 * права на правку нет.
 */

/** Флаг — только настоящий boolean, иначе значение по умолчанию. */
const booleanOr = (value: unknown, fallback: boolean): boolean =>
    typeof value === 'boolean' ? value : fallback;

/** Ссылка поддержки уходит в href: пропускаем только http(s), иначе — «не настроена». */
export const safeSupportUrl = (value: unknown): string | null => {
    const raw = nonEmptyString(value);
    if (!raw) return null;
    try {
        const { protocol } = new URL(raw);
        return protocol === 'https:' || protocol === 'http:' ? raw : null;
    } catch {
        return null;
    }
};

/**
 * «Быстрые периоды в шапке» — только включённым и только настоящим true,
 * как «в коммерцию»: нет поля (старый сервер) или не true — выключено.
 */
const quickPeriodsOf = (raw: unknown): Pick<PortalViewSettings, 'quickPeriods'> =>
    raw === true ? { quickPeriods: true } : {};

/**
 * Вид разбора звонка: объект — шесть настроек (битые поля — по умолчанию);
 * нет или не объект — поля нет совсем (старый сервер).
 */
const callViewOf = (raw: unknown): Pick<PortalViewSettings, 'callView'> => {
    const callView = resolveCallViewSettings(raw);
    return callView === null ? {} : { callView };
};

const normalizeView = (raw: unknown): PortalViewSettings => {
    const defaults = defaultPortalViewSettings();
    if (!isRecord(raw)) return defaults;
    return {
        ...callViewOf(raw.callView),
        tabsHidden: stringList(raw.tabsHidden),
        chartsEnabled: booleanOr(raw.chartsEnabled, defaults.chartsEnabled),
        badgesMain: stringList(raw.badgesMain),
        labels: normalizeIndicatorLabels(raw.labels),
        plansEvents: booleanOr(raw.plansEvents, defaults.plansEvents),
        plansMerged: booleanOr(raw.plansMerged, defaults.plansMerged),
        plansCallings: booleanOr(raw.plansCallings, defaults.plansCallings),
        airtimeMerged: booleanOr(raw.airtimeMerged, defaults.airtimeMerged),
        planColumnsHidden: stringList(raw.planColumnsHidden),
        // Старый бэк поля не знает — выключено, как по умолчанию на портале.
        dueEnabled: booleanOr(raw.dueEnabled, defaults.dueEnabled),
        decisionCallsEnabled: booleanOr(
            raw.decisionCallsEnabled,
            defaults.decisionCallsEnabled,
        ),
        ...normalizeBreakdownsView(raw),
        ...quickPeriodsOf(raw.quickPeriods),
        // Вид таблиц по умолчанию: старый бэк полей не знает — как до 15.12.
        tableGroups: raw.tableGroups === true,
        tableHeaderMode: isReportTableHeaderMode(raw.tableHeaderMode)
            ? raw.tableHeaderMode
            : defaults.tableHeaderMode,
        defaultColumns: stringList(raw.defaultColumns),
        columnsForAllAt: nonEmptyString(raw.columnsForAllAt),
        updatedBy: nonEmptyString(raw.updatedBy),
        updatedAt: nonEmptyString(raw.updatedAt),
    };
};

const normalizeTab = (raw: UnknownRecord): PortalViewTabOption | null => {
    const code = nonEmptyString(raw.code);
    const name = nonEmptyString(raw.name);
    return code && name ? { code, name, common: raw.common === true } : null;
};

const normalizeBadge = (raw: UnknownRecord): PortalViewBadgeOption | null => {
    const id = nonEmptyString(raw.id);
    const title = nonEmptyString(raw.title);
    if (!id || !title) return null;
    return {
        id,
        title,
        hint: nonEmptyString(raw.hint),
        group: raw.group === 'methodology' ? 'methodology' : 'general',
        callTypes: stringList(raw.callTypes),
        mainByDefault: raw.mainByDefault === true,
    };
};

const normalizeMethodology = (raw: unknown): PortalViewMethodology | null => {
    if (!isRecord(raw)) return null;
    const code = nonEmptyString(raw.code);
    const title = nonEmptyString(raw.title);
    return code && title ? { code, title } : null;
};

const normalizeOptions = (raw: unknown): PortalViewOptions => {
    if (!isRecord(raw)) {
        return {
            tabs: [],
            badges: [],
            methodology: null,
            indicators: [],
            ...normalizeBreakdownsOptions(raw),
        };
    }
    return {
        tabs: recordList(raw.tabs)
            .map(normalizeTab)
            .filter((tab): tab is PortalViewTabOption => tab !== null),
        badges: recordList(raw.badges)
            .map(normalizeBadge)
            .filter((badge): badge is PortalViewBadgeOption => badge !== null),
        methodology: normalizeMethodology(raw.methodology),
        indicators: normalizeIndicators(raw.indicators),
        ...normalizeBreakdownsOptions(raw),
    };
};

export const normalizePortalViewResponse = (raw: unknown): PortalViewResponse => {
    const body = isRecord(raw) ? raw : {};
    return {
        view: normalizeView(body.view),
        canEdit: body.canEdit === true,
        canEditTableView: body.canEditTableView === true,
        supportUrl: safeSupportUrl(body.supportUrl),
        options: normalizeOptions(body.options),
    };
};
