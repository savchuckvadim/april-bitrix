/**
 * Текст шапки колонки показателя: не шире 180px (корневой шрифт приложения
 * 14px — ширина в px, не rem), длинное название обрезается «…», полное —
 * в подсказке. Тот же класс — в итоговых таблицах приложения.
 */
export const RTABLE_HEADER_TEXT_CLASS = 'block max-w-[180px] truncate';

/*
 * Классы вида таблицы (необязательные пропсы RTable). Строки целиком —
 * Tailwind находит классы только в исходниках как есть. Тот же набор берут
 * итоговые таблицы приложений, чтобы закрепление выглядело одинаково.
 */

/** Компактная шапка: текст переносится в 2–3 строки, мелкий кегль. */
export const RTABLE_COMPACT_HEADER_TEXT_CLASS =
    'line-clamp-3 max-w-[120px] whitespace-normal break-words text-right text-xs leading-tight';

/** Ячейка шапки в компактной плотности: высота по содержимому, перенос. */
export const RTABLE_COMPACT_HEAD_CLASS =
    'h-auto px-1.5 py-1 align-bottom whitespace-normal';

/** Ячейка значения и имени в компактной плотности. */
export const RTABLE_COMPACT_CELL_CLASS = 'px-1.5 py-1';

/**
 * Клетка верхней строки двухуровневой шапки (подпись группы или пустая над
 * колонкой вне группы): фон таблицы без заливки колонок — заливка только в
 * нижней строке шапки и в теле. Разделители групп — groupEdgeClasses.
 */
export const RTABLE_GROUP_HEAD_CLASS =
    'text-center bg-popover text-primary text-xs font-semibold';

/** Разделитель группы слева и справа (не у края таблицы и не у «Менеджера»). */
export const RTABLE_GROUP_EDGE_LEFT_CLASS = 'border-l';
export const RTABLE_GROUP_EDGE_RIGHT_CLASS = 'border-r';

/** Подпись группы колонок в компактной плотности. */
export const RTABLE_COMPACT_GROUP_HEAD_CLASS = 'h-auto py-1 whitespace-normal';

/** Закреплённая шапка: держится сверху при прокрутке контейнера таблицы. */
export const RTABLE_STICKY_HEADER_CLASS = 'sticky top-0 z-20';

/**
 * Контейнер длинной таблицы с закреплённой шапкой прокручивается сам: без
 * ограничения высоты прокручивается страница, и шапке не к чему прилипать.
 * У края таблицы колесо листает страницу дальше (без overscroll-contain).
 */
export const RTABLE_STICKY_SCROLL_CLASS =
    '[&_[data-slot=table-container]]:max-h-[70vh]';

/**
 * Закреплённый первый столбец: непрозрачный фон (значения не просвечивают
 * при прокрутке) и тень-разделитель справа.
 */
export const RTABLE_STICKY_FIRST_CELL_CLASS =
    'sticky left-0 z-10 bg-popover shadow-[inset_-1px_0_0_var(--border),6px_0_6px_-6px_rgb(0_0_0/0.25)]';

/**
 * Подсветка строки при наведении у закреплённой ячейки имени: тот же тон,
 * что у строки (hover:bg-muted/50), но непрозрачный — смесь с фоном таблицы.
 */
export const RTABLE_STICKY_ROW_HOVER_CLASS =
    '[tr:hover>&]:bg-[color-mix(in_srgb,var(--muted)_50%,var(--popover))]';
