import type { PreflightColumns } from '@/modules/processes/event/lib/send-preflight-sections';

/**
 * Окно не выше видимой области фрейма Битрикс24 (она ниже экрана): шапка и
 * кнопки всегда видны, прокручивается только середина. `dvh` — там, где
 * поддержан (видимая высота с учётом панелей браузера), иначе `vh`.
 */
export const PREFLIGHT_CARD_CLASS =
    'gap-4 overflow-hidden max-h-[calc(100vh-5rem)] supports-[height:100dvh]:max-h-[calc(100dvh-5rem)]';

/**
 * Окно ближе к верху, а не по центру (владелец 08.12.2026): с небольшим
 * отступом сверху, чтобы длинное окно не уезжало вниз за видимую часть
 * фрейма. Перебивает `top-[50%]` и `translate-y-[-50%]` базового окна.
 */
export const PREFLIGHT_DIALOG_CLASS = 'top-10 translate-y-0';

/**
 * Середина окна — ОДНА прокрутка на все колонки сразу. Она же контейнер
 * (`@container`): встают ли колонки рядом, решает ширина самой области, а
 * не экрана — у окна своя ширина. `-mx-6 px-6` — полоса прокрутки у края
 * окна, а не вплотную к колонкам.
 */
export const PREFLIGHT_SCROLL_CLASS =
    '@container -mx-6 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-6';

/** Сетка разделов: по умолчанию — друг под другом. */
export const PREFLIGHT_GRID_CLASS = 'grid items-start gap-x-6 gap-y-5';

/**
 * Колонки рядом — только когда каждой достаётся не меньше ~15rem: две — от
 * 32rem ширины области, три — от 48rem. Уже (узкий фрейм) — разделы встают
 * друг под другом, горизонтальной прокрутки нет.
 */
export const PREFLIGHT_COLUMNS_CLASS: Record<PreflightColumns, string> = {
    1: '',
    2: '@lg:grid-cols-2',
    3: '@3xl:grid-cols-3',
};

/**
 * Широкий раздел (отчёт о презентации) занимает две колонки сетки — с той
 * же ширины области, с которой колонки встают рядом.
 */
export const PREFLIGHT_WIDE_SPAN_CLASS: Record<PreflightColumns, string> = {
    1: '',
    2: '@lg:col-span-2',
    3: '@3xl:col-span-2',
};
