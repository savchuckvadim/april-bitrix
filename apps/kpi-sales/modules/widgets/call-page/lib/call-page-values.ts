/**
 * Проверки значений ответа страницы звонка: число печатается только
 * настоящее, текст — только непустой. Чистые функции.
 */

/** Настоящее конечное число: не null, не NaN. */
export const isNumber = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);

/** Строка с текстом; пустая, из пробелов или не строка — null. */
export const textOrNull = (value: string | null | undefined): string | null =>
    typeof value === 'string' && value.trim() !== '' ? value : null;
