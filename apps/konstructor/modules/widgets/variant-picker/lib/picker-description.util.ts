import type { ComplectVariantStatus } from '@/modules/entities/complect-variant';

/** Строка под заголовком выбора варианта: сколько их у сделки, видно только по загруженному списку. */
export const pickerDescription = (status: ComplectVariantStatus, count: number): string => {
    if (status === 'error') return 'Список вариантов не загрузился.';
    if (status === 'loading' && !count) return 'Список вариантов загружается.';
    return `У сделки вариантов: ${count}. Выберите, с каким работать, или начните новый.`;
};
