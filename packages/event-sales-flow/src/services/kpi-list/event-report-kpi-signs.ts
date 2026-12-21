// package-adapted: режима ТМЦ в контексте пакета нет — гейт !ctx.isTmcMode срезан.
import {
    AUTO_EVENT_TAG_CODE,
    EventTagDefinition,
    eventSignTags,
    eventTagAppliesTo,
    isSaleSourceTag,
} from '../../shared/event-tags/event-tags.const';
import { ClientTypeCode } from '../../shared/client-type/client-type.const';
import { clientTypeSnapshot } from '../../shared/client-type/client-type-snapshot';
import {
    EventActionCode,
    EventReportEventType,
    isColdEventType,
} from '../../types/event-report.event-codes';
import type { EventReportContext } from '../context/event-report.context';
import type { KpiScenario } from './event-report-kpi-payload.builder';
import { reportSaleSources } from '../sale-source/sale-source';

/**
 * Признаки записи KPI и «ОП История» (задача «Отчёт alfacentr», 10.12.2026):
 * коды признаков события (`tags`) и тип клиента (`client_type`) — снимок на
 * момент отчёта. По ним отчёт KPI даёт подколонки «в т. ч. …» и разрез
 * «бюджет / коммерсы».
 */
export interface EventReportKpiSigns {
    /** Каталог признаков портала (`event_tags`); пусто — ручных признаков нет. */
    readonly tagCatalog: readonly EventTagDefinition[];
    /** Тип клиента: компания → сделка → лид; null — не задан или поля нет. */
    readonly clientType: ClientTypeCode | null;
}

/** Без установки (тесты, легаси-вызовы): ручных признаков и типа нет. */
export const NO_KPI_SIGNS: EventReportKpiSigns = {
    tagCatalog: [],
    clientType: null,
};

/**
 * Признаки отчёта по уже загруженному контексту: каталог портала и тип
 * клиента из компании, основной сделки (без неё — сделки запуска) и лида.
 * Запросов в Битрикс нет.
 */
export const resolveEventReportKpiSigns = (
    ctx: EventReportContext,
    tagCatalog: readonly EventTagDefinition[],
): EventReportKpiSigns => ({
    tagCatalog,
    clientType: clientTypeSnapshot(ctx.portal, {
        company: ctx.company,
        deal: ctx.currentBaseDeal ?? ctx.ownerDeal,
        lead: ctx.lead,
    }),
});

/**
 * «Взят в работу» (решение владельца 10.12.2026): результативный отчёт по
 * холодной работе (ХО, заявка, входящий лид) со статусом «в работе» или
 * «отложено» (`isInWork`: отложено — та же работа, просто на большой срок),
 * в котором запланировано следующее событие (любой план). Независимо от
 * того, создаётся основная сделка этим отчётом или она уже была. Недозвон,
 * лид без сделок, режим ТМЦ и постпродажа — без признака.
 */
export function isTakenToWorkReport(ctx: EventReportContext): boolean {
    return (
        isColdEventType(ctx.reportEventType) &&
        ctx.isResult &&
        ctx.isInWork &&
        ctx.isPlanned &&
        ctx.isDealFlow &&
        !ctx.isPostSale
    );
}

/**
 * Тип события, о котором запись: признаки отмечены про СОСТОЯВШЕЕСЯ событие
 * отчёта. План — следующее событие, ручные признаки на него не переносятся
 * (null); уникальные презентации — копии записей, признаки едут с ними.
 */
function recordEventType(
    ctx: EventReportContext,
    scenario: KpiScenario,
): EventReportEventType | null {
    switch (scenario) {
        case 'report':
            return ctx.reportEventType;
        case 'unplanned_presentation_plan':
        case 'presentation_done':
            return 'presentation';
        case 'final':
            return ctx.reportEventType ?? ctx.planEventType;
        case 'plan':
        case 'unique':
            return null;
    }
}

/**
 * Обычные (ручные) признаки записи: отмеченные в `report.tags`, из
 * каталога и подходящие типу события записи — как на проде. На финале
 * (продажа и отказ) признаки с типом `sale` не пишутся из report.tags:
 * источник продажи на финале — только выбранное в `sale.sources`, иначе
 * «источники продажи» записи читались бы неоднозначно.
 */
function manualRecordTags(
    ctx: EventReportContext,
    scenario: KpiScenario,
): string[] {
    const eventType = recordEventType(ctx, scenario);
    if (!eventType) return [];
    const chosen = new Set(ctx.dto.report?.tags ?? []);
    const isFinal = scenario === 'final';
    return eventSignTags(ctx.kpiSigns.tagCatalog)
        .filter(
            tag =>
                chosen.has(tag.code) &&
                eventTagAppliesTo(tag, eventType) &&
                !(isFinal && isSaleSourceTag(tag)),
        )
        .map(tag => tag.code);
}

/**
 * Источники продажи на записи: только на финальной записи «Продажа» и без
 * гейта по типу события (у быстрого итога без дела типа нет, а источник
 * обязан доехать) — из `sale.sources`, в порядке каталога. Звонок,
 * презентация и план их не несут.
 */
function saleSourceRecordTags(
    ctx: EventReportContext,
    scenario: KpiScenario,
): string[] {
    return scenario === 'final' ? reportSaleSources(ctx) : [];
}

/**
 * Коды признаков записи: обычные признаки ({@link manualRecordTags}),
 * источники продажи на финале продажи ({@link saleSourceRecordTags}) плюс
 * автоматический «Взят в работу» на записи «состоялся» холодного события.
 * Нет ни одного — undefined, поле не пишется.
 */
export function kpiRecordTags(
    ctx: EventReportContext,
    scenario: KpiScenario,
    action: EventActionCode,
): string[] | undefined {
    const tags = [
        ...manualRecordTags(ctx, scenario),
        ...saleSourceRecordTags(ctx, scenario),
    ];
    if (
        scenario === 'report' &&
        action === 'done' &&
        isTakenToWorkReport(ctx)
    ) {
        tags.push(AUTO_EVENT_TAG_CODE.takenToWork);
    }
    return tags.length ? [...new Set(tags)] : undefined;
}
