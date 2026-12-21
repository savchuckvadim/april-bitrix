import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import {
    getIsLeadContext,
    getIsTmcMode,
} from '@/modules/app/lib/utills/app-state-util';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { selectIsPostSale } from '@/modules/entities/EventPlan/lib/post-sale';
import { getTaskLinks } from '@/modules/entities/EventTask/lib/task-links';
import { getPresentationCategoryId } from '@/modules/entities/EventSale/lib/presentation-deals';
// Прямой путь: барель отчёта о презентации тянет UI формы.
import { presentationReportEventKey } from '@/modules/features/AfterPresentation/lib/check-presentation.event-key';
import { selectEventTagCatalog } from '@/modules/features/EventTags/lib/event-tags-selectors';
import {
    isEventSignTag,
    saleSourceTags,
} from '@/modules/features/EventTags/lib/event-tags-catalog';
import { buildSaleSourceOptions } from './sale-source-options';
import {
    pickPresetRecords,
    presetSaleSources,
    type PresetScope,
} from './sale-source-preset';
import { SALE_SOURCE_PULT_MAX } from './sale-source-texts';

/** Источники продажи каталога портала (признаки с типом «sale»). */
export const selectSaleSourceCatalog = createSelector(
    [selectEventTagCatalog],
    catalog => saleSourceTags(catalog),
);

/**
 * Читать ли записи проведённых презентаций ради предвыбора: только если
 * есть источник с двумя ролями — «чистый» источник на презентации не
 * пишется никогда, искать его там незачем.
 */
export const selectSaleSourceNeedsPreset = (state: RootState): boolean =>
    selectSaleSourceCatalog(state).some(isEventSignTag);

/** Источник не нужен: постпродажа или режим ТМЦ (как правило бэка). */
export const selectIsSaleSourceExempt = (state: RootState): boolean =>
    selectIsPostSale(state) || getIsTmcMode(state);

/**
 * Блок «Источник продажи» на экране: статус «Продажа» (форма дела или
 * быстрый итог), не лид, не постпродажа и не ТМЦ, в каталоге есть
 * источники. Скрыт — источники не уходят вовсе.
 */
export const selectIsSaleSourceVisible = (state: RootState): boolean =>
    state.eventReport.report[EV_REPORT_PROP.WORK_STATUS].current.code ===
        'success' &&
    !getIsLeadContext(state) &&
    !selectIsSaleSourceExempt(state) &&
    selectSaleSourceCatalog(state).length > 0;

/**
 * К каким сделкам относится продажа — для сужения предвыбора. Основная:
 * сделка встройки (если это не сделка презентаций) и сделки из привязок
 * дела, кроме сделок презентаций клиента.
 */
export const selectSaleSourceScope = createSelector(
    [
        (state: RootState) => state.eventSale.presDeals.current,
        (state: RootState) => state.eventSale.presDeals.items,
        (state: RootState) => state.app.bitrix.deal,
        (state: RootState) => state.eventTask.current,
        (state: RootState) => state.portal.portal?.bitrixDeal?.categories,
    ],
    (current, presDeals, deal, task, categories): PresetScope => {
        const presCategoryId = getPresentationCategoryId(categories);
        const presIds = new Set(presDeals.map(item => Number(item.ID)));
        const placementId = Number(deal?.ID) || 0;
        // Сырая строка сделки встройки: CATEGORY_ID в типе BXDeal нет.
        const placementCategory = (
            deal as unknown as { CATEGORY_ID?: unknown } | null
        )?.CATEGORY_ID;
        const isPlacementPres =
            presCategoryId !== null &&
            Number(placementCategory) === presCategoryId;
        const candidates = [
            ...(placementId && !isPlacementPres ? [placementId] : []),
            ...getTaskLinks(task).dealIds,
        ];
        return {
            presDealId: Number(current?.ID) || null,
            baseDealIds: [
                ...new Set(candidates.filter(id => id > 0 && !presIds.has(id))),
            ],
        };
    },
);

/** Предвыбранные коды; запись не прочитана или упала — пусто. */
export const selectSaleSourcePreset = createSelector(
    [
        selectSaleSourceCatalog,
        (state: RootState) => state.eventSale.presRecords,
        selectSaleSourceScope,
    ],
    (sources, presRecords, scope): string[] =>
        presRecords.status === 'ready'
            ? presetSaleSources(
                  sources,
                  pickPresetRecords(presRecords.items, scope),
              )
            : [],
);

/** Отметки текущей формы: чужие (другого дела/клиента) не действуют. */
const selectCurrentOverrides = createSelector(
    [
        (state: RootState) => state.saleSource,
        (state: RootState) => presentationReportEventKey(state),
    ],
    (saleSource, eventKey) =>
        saleSource.eventKey === eventKey ? saleSource.overrides : {},
);

/** Чипы блока: ручная отметка сильнее предвыбора. */
export const selectSaleSourceOptions = createSelector(
    [selectSaleSourceCatalog, selectCurrentOverrides, selectSaleSourcePreset],
    (sources, overrides, preset) =>
        buildSaleSourceOptions({ sources, overrides, preset }),
);

/**
 * Коды отмеченных источников — в `sale.sources` отчёта. Блок скрыт (не
 * продажа, постпродажа, ТМЦ) — пусто: молча, без показа, не уходит ничего.
 */
export const selectReportSaleSources = (state: RootState): string[] =>
    selectIsSaleSourceVisible(state)
        ? selectSaleSourceOptions(state)
              .filter(option => option.checked)
              .map(option => option.code)
        : [];

/** Источник обязателен прямо сейчас (настройка портала и блок на экране). */
export const selectIsSaleSourceRequired = (state: RootState): boolean =>
    state.app.config.requireSaleSource && selectIsSaleSourceVisible(state);

/** Обязателен, а не отмечен ни один — отправка не уйдёт. */
export const selectIsSaleSourceMissing = (state: RootState): boolean =>
    selectIsSaleSourceRequired(state) &&
    selectReportSaleSources(state).length === 0;

/** Где стоит блок в форме дела: строкой пульта или отдельным рядом. */
export type SaleSourcePlacement = 'pult' | 'row';

export const selectSaleSourcePlacement = (
    state: RootState,
): SaleSourcePlacement =>
    selectSaleSourceCatalog(state).length > SALE_SOURCE_PULT_MAX
        ? 'row'
        : 'pult';
