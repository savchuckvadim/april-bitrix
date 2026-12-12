/**
 * Записи KPI за числом в виде строк экрана: время, тип, действие, «на
 * когда», название и комментарий, ссылки на клиента. Записи — из ответа
 * дайджеста (правило отбора — recordsOfMetric сущности).
 */
import {
    formatDateTimeShort,
    timeOfDateTime,
    type DigestRecord,
} from '@/modules/entities/digest';
import type { CatalogNames } from '../../lib/catalog-names.util';
import { parseCrmRefs, type CrmRefLink } from '../../lib/digest-crm-refs.util';
import { listElementLink } from '../../lib/digest-links.util';
import { searchTextOf } from './drill-list.util';

export interface DrillRecordView {
    key: string;
    /** Когда сделана запись: в день дайджеста — «10:15», иначе «10.12 18:40». */
    time: string;
    type: string;
    action: string;
    /** Причина нерезультата; нет — null. */
    reason: string | null;
    /** «На когда» — срок плана/переноса; нет — «—». */
    planDate: string;
    title: string;
    comment: string;
    /** Ссылка на элемент списка KPI; нет — null. */
    href: string | null;
    crm: CrmRefLink[];
    searchText: string;
}

export interface DrillRecordsContext {
    domain: string;
    listId: string;
    /** День дайджеста, YYYY-MM-DD. */
    date: string;
}

/** Момент записи относительно дня дайджеста; нет — «—». */
export const recordMomentLabel = (value: string | null | undefined, date: string): string => {
    if (!value) return '—';
    const text = value.startsWith(date) ? timeOfDateTime(value) : formatDateTimeShort(value);
    return text || '—';
};

const typeLabel = (record: DigestRecord, names: CatalogNames): string =>
    record.typeName ??
    (record.typeCode ? (names.types[record.typeCode] ?? record.typeCode) : '—');

const actionLabel = (record: DigestRecord, names: CatalogNames): string =>
    record.actionName ??
    (record.actionCode ? (names.actions[record.actionCode] ?? record.actionCode) : '—');

const reasonLabel = (record: DigestRecord, names: CatalogNames): string | null =>
    record.noresultReason
        ? (names.reasons[record.noresultReason] ?? record.noresultReason)
        : null;

export const buildDrillRecordViews = (
    records: readonly DigestRecord[],
    names: CatalogNames,
    context: DrillRecordsContext,
): DrillRecordView[] =>
    records.map(record => {
        const type = typeLabel(record, names);
        const action = actionLabel(record, names);
        const reason = reasonLabel(record, names);
        const title = record.name || `Запись №${record.id}`;
        return {
            key: record.id,
            time: recordMomentLabel(record.eventDate, context.date),
            type,
            action,
            reason,
            planDate: record.planDate ? formatDateTimeShort(record.planDate) || '—' : '—',
            title,
            comment: record.comment,
            href: listElementLink(context.domain, context.listId, record.id),
            crm: parseCrmRefs(record.crmRefs, record.companyId),
            searchText: searchTextOf([title, record.comment, type, action, reason]),
        };
    });
