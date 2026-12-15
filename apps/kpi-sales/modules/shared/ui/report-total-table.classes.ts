/** Классы итоговой таблицы показателей. */

/** Строка «Итого» — лёгкий тон. */
export const TOTAL_ROW_CLASS = 'bg-muted/50';

/**
 * Закреплённая ячейка «Итого»: тот же тон строки, но непрозрачный — смесь
 * с фоном таблицы, чтобы значения не просвечивали при прокрутке.
 */
export const TOTAL_STICKY_NAME_CELL_CLASS =
    'bg-[color-mix(in_srgb,var(--muted)_50%,var(--popover))]';

/** Шапка и первая ячейка итога — жирным, как раньше. */
export const TOTAL_HEAD_CLASS = 'font-bold';

/** Подпись первой колонки и строки итога. */
export const TOTAL_FIRST_CELL_NAME = 'Показатель';
export const TOTAL_ROW_NAME = 'Итого';
