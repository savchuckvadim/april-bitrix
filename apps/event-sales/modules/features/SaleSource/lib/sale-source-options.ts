import type { EventTagDefinition } from '@/modules/features/EventTags/lib/event-tags-catalog';

export interface SaleSourceOption {
    code: string;
    title: string;
    checked: boolean;
    /** Отмечен по проведённой презентации (а не руками). */
    isPreset: boolean;
}

export interface SaleSourceOptionsInput {
    /** Источники каталога в его порядке. */
    sources: readonly EventTagDefinition[];
    /** Ручные отметки менеджера: код → отмечен. */
    overrides: Readonly<Record<string, boolean>>;
    /** Коды, предвыбранные по презентациям. */
    preset: readonly string[];
}

/**
 * Чипы блока «Источник продажи»: отметка — ручная, если менеджер трогал
 * источник, иначе предвыбор по проведённым презентациям. Чистая функция —
 * её читают и блок, и сборка отчёта, и проверка обязательности.
 */
export const buildSaleSourceOptions = (
    input: SaleSourceOptionsInput,
): SaleSourceOption[] => {
    const preset = new Set(input.preset);
    return input.sources.map(tag => ({
        code: tag.code,
        title: tag.title,
        checked: input.overrides[tag.code] ?? preset.has(tag.code),
        isPreset: preset.has(tag.code),
    }));
};
