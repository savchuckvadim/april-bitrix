/**
 * Формы экрана соответствий: вкладки, колонки, черновик и готовые к показу
 * строки. Бэк их не знает — это состояние админки.
 */
import type { ComboboxOption } from '@workspace/april-ui/fields';
import type { Tone } from '@workspace/april-ui/tones';
import type { OnecItemRef, OnecMappingCell, OnecMappingEntityType } from './index';

/** Вкладка экрана: тип сущности и тексты. */
export interface OnecMappingTab {
    type: OnecMappingEntityType;
    label: string;
    description: string;
    /** Что сказать, если наших записей нет. */
    emptyText: string;
}

/** Колонка таблицы: слот ячейки и справочники, из которых выбирают. */
export interface OnecMappingColumn {
    /** Справочник ячейки; у сущности с одним соответствием на все справочники — общий слот. */
    slot: string;
    title: string;
    catalogs: readonly string[];
}

/** Варианты выбора колонки и ссылка на элемент по значению варианта. */
export interface OnecColumnOptions {
    options: ComboboxOption[];
    refs: ReadonlyMap<string, OnecItemRef>;
}

/** Правка ячейки в черновике; `item: null` — снять соответствие. */
export interface OnecMappingDraftCell {
    entityCode: string;
    /** Куда пишем: справочник выбранного элемента, у снятия — справочник ячейки. */
    catalog: string;
    item: OnecItemRef | null;
}

/** Черновик вкладки: ключ ячейки → правка. */
export type OnecMappingDraft = Readonly<Record<string, OnecMappingDraftCell>>;

/** Обновление черновика вкладки. */
export type OnecMappingDraftUpdate = (draft: OnecMappingDraft) => OnecMappingDraft;

/** Откуда значение ячейки на экране. */
export type OnecMappingCellStatus = 'draft' | 'manual' | 'auto' | 'empty';

/** Бейдж ячейки. */
export interface OnecMappingBadge {
    key: string;
    label: string;
    tone: Tone;
    title: string;
}

/** Ячейка, готовая к показу. */
export interface OnecMappingCellView {
    key: string;
    /** Значение варианта выбора; не выбрано — undefined. */
    value: string | undefined;
    options: ComboboxOption[];
    /** Что стоит в ячейке с учётом черновика. */
    effective: OnecItemRef | null;
    badges: OnecMappingBadge[];
    /** Подсказка автоподбора, если она отличается от выбранного. */
    suggestion: OnecItemRef | null;
    suggestionLabel: string | null;
}

/** Строка, готовая к показу; ячейки по колонкам. */
export interface OnecMappingRowView {
    entityCode: string;
    entityName: string;
    hint: string | null;
    cells: Array<{ slot: string; view: OnecMappingCellView | null }>;
}

/** Где живёт ячейка: для правки черновика по ключу. */
export interface OnecMappingCellContext {
    entityCode: string;
    slot: string;
    cell: OnecMappingCell;
}

/** Строки и контексты ячеек вкладки. */
export interface OnecMappingView {
    rows: OnecMappingRowView[];
    contexts: ReadonlyMap<string, OnecMappingCellContext>;
}

/** Сколько ячеек заполнено и что требует внимания. */
export interface OnecMappingStats {
    cells: number;
    filled: number;
    /** Пустые ячейки, для которых есть подсказка. */
    suggested: number;
    /** Выбранные элементы, которых нет в последней выгрузке. */
    removed: number;
}
