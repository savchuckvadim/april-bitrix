import { KPI_COMMERCE_CLIENT_TYPE_CODES } from '@/modules/shared/lib/kpi-tag-indicator-codes.util';
import type {
    PortalViewOptions,
    PortalViewSettings,
    PortalViewTagColumn,
    PortalViewTagOption,
} from '../model/types';
import {
    isRecord,
    nonEmptyString,
    recordList,
    stringList,
    type UnknownRecord,
} from './portal-view-guards';

/**
 * Подколонки вида отчёта из сырого ответа: признаки «в т. ч.», разрез по
 * типу клиента, «Просрочено (задачи)» и справочники к ним. Старый бэк полей
 * не знает — выключено и пусто, как по умолчанию на портале.
 */

const uniqueStrings = (value: unknown): string[] => [...new Set(stringList(value))];

const normalizeTagColumn = (raw: UnknownRecord): PortalViewTagColumn | null => {
    const tag = nonEmptyString(raw.tag);
    const indicators = uniqueStrings(raw.indicators);
    return tag && indicators.length ? { tag, indicators } : null;
};

/** Подколонки признаков: без признака и без показателей — отбрасываются. */
export const normalizeTagColumns = (value: unknown): PortalViewTagColumn[] =>
    recordList(value)
        .map(normalizeTagColumn)
        .filter((column): column is PortalViewTagColumn => column !== null);

const normalizeTagOption = (raw: UnknownRecord): PortalViewTagOption | null => {
    const code = nonEmptyString(raw.code);
    const title = nonEmptyString(raw.title);
    return code && title ? { code, title } : null;
};

/** Признаки портала: только с кодом и названием, без повторов кода. */
export const normalizeTagOptions = (value: unknown): PortalViewTagOption[] => {
    const seen = new Set<string>();
    return recordList(value)
        .map(normalizeTagOption)
        .filter((tag): tag is PortalViewTagOption => {
            if (tag === null || seen.has(tag.code)) return false;
            seen.add(tag.code);
            return true;
        });
};

type BreakdownsView = Pick<
    PortalViewSettings,
    | 'tasksOverdueEnabled'
    | 'tagColumns'
    | 'clientTypeSplit'
    | 'clientTypeCommerceMerge'
    | 'takenToWorkEnabled'
    | 'takenToWorkCommerceTypes'
    | 'sentToDecisionEnabled'
>;

/** Типы коммерции «Взято в работу»: только известные коды; пусто — все четыре. */
export const normalizeCommerceTypes = (value: unknown): string[] => {
    const given = new Set(stringList(value));
    const known = KPI_COMMERCE_CLIENT_TYPE_CODES.filter(code => given.has(code));
    return known.length ? known : [...KPI_COMMERCE_CLIENT_TYPE_CODES];
};

/**
 * Поля настроек: флаг — только настоящий boolean, наборы — очищены.
 * «В коммерцию» — только включённым, как присылает сервер (выключено —
 * поля нет, вид прежний).
 */
export const normalizeBreakdownsView = (raw: UnknownRecord): BreakdownsView => ({
    tasksOverdueEnabled: raw.tasksOverdueEnabled === true,
    tagColumns: normalizeTagColumns(raw.tagColumns),
    clientTypeSplit: uniqueStrings(raw.clientTypeSplit),
    ...(raw.clientTypeCommerceMerge === true ? { clientTypeCommerceMerge: true } : {}),
    takenToWorkEnabled: raw.takenToWorkEnabled === true,
    takenToWorkCommerceTypes: normalizeCommerceTypes(raw.takenToWorkCommerceTypes),
    sentToDecisionEnabled: raw.sentToDecisionEnabled === true,
});

type BreakdownsOptions = Pick<PortalViewOptions, 'tags' | 'breakdownBases'>;

/** Справочники формы: признаки и колонки, у которых бывают подколонки. */
export const normalizeBreakdownsOptions = (raw: unknown): BreakdownsOptions =>
    isRecord(raw)
        ? {
              tags: normalizeTagOptions(raw.tags),
              breakdownBases: uniqueStrings(raw.breakdownBases),
          }
        : { tags: [], breakdownBases: [] };
