import type { EventTagDefinition } from '@/modules/features/EventTags/lib/event-tags-catalog';
import type { PresentationDoneRecord } from '@/modules/entities/EventSale/lib/presentation-records';

/**
 * Предвыбор источников продажи по проведённым презентациям (решение
 * владельца 21.12.2026): источники, отмеченные признаком на записях
 * «Презентация состоялась» этой продажи, уже отмечены — менеджер может
 * снять. Предзаполнение из полей компании к источнику НЕ применяется.
 */

/** К чему относится продажа: выбранная сделка презентации и основная. */
export interface PresetScope {
    /** «Сделка презентации» пульта; null — не выбрана. */
    presDealId: number | null;
    /** Основная сделка (сделки) продажи; пусто — неизвестна. */
    baseDealIds: readonly number[];
}

const boundTo = (
    records: readonly PresentationDoneRecord[],
    dealIds: readonly number[],
): PresentationDoneRecord[] => {
    const bindings = new Set(dealIds.map(id => `D_${id}`));
    return records.filter(record =>
        record.bindings.some(binding => bindings.has(binding)),
    );
};

/**
 * Записи, по которым предвыбираем, — самый узкий уровень, где они есть:
 * выбранная «Сделка презентации» → основная сделка → вся компания (так
 * записи прочитаны). На уровне записей нет — берётся следующий.
 */
export const pickPresetRecords = (
    records: readonly PresentationDoneRecord[],
    scope: PresetScope,
): readonly PresentationDoneRecord[] => {
    if (scope.presDealId) {
        const own = boundTo(records, [scope.presDealId]);
        if (own.length) return own;
    }
    if (scope.baseDealIds.length) {
        const own = boundTo(records, scope.baseDealIds);
        if (own.length) return own;
    }
    return records;
};

/** Источники каталога, отмеченные признаком на записях, — в порядке каталога. */
export const presetSaleSources = (
    sources: readonly EventTagDefinition[],
    records: readonly PresentationDoneRecord[],
): string[] => {
    const tags = new Set(records.flatMap(record => record.tags));
    return sources.filter(tag => tags.has(tag.code)).map(tag => tag.code);
};
