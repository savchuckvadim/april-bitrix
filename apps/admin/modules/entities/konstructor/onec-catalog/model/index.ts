/**
 * Справочники 1С портала (`admin/konstructor/onec/catalog*`): выгрузка
 * бухгалтера, сводка, элементы и ручная правка. Доменные имена поверх
 * сгенерированных DTO `@workspace/nest-admin-api` — переименование на бэке
 * правит только этот файл.
 */
import type {
    AdminOnecCatalogItemDto,
    AdminOnecCatalogItemPatchDto,
    AdminOnecCatalogListDto,
    AdminOnecCatalogListParams,
    AdminOnecCatalogSummaryDto,
    AdminOnecImportReportDto,
    AdminOnecImportSectionDto,
    AdminOnecMovedMappingDto,
} from '@workspace/nest-admin-api';
import type { Tone } from '@workspace/april-ui/tones';

/** Сводка справочника: сколько элементов, удалённых, папок. */
export type OnecCatalogSummary = AdminOnecCatalogSummaryDto;
/** Отчёт загрузки выгрузки (и пробной, и настоящей). */
export type OnecImportReport = AdminOnecImportReportDto;
/** Итог загрузки одного справочника. */
export type OnecImportSection = AdminOnecImportSectionDto;
/** Соответствие, переехавшее на элемент с новым guid. */
export type OnecMovedMapping = AdminOnecMovedMappingDto;
/** Параметры списка элементов. */
export type OnecCatalogListParams = AdminOnecCatalogListParams;

/** Элемент справочника 1С; `id` — uuid строки. */
export type OnecCatalogItem = AdminOnecCatalogItemDto;
/** Страница элементов. */
export type OnecCatalogPage = AdminOnecCatalogListDto;

/**
 * Ручная правка элемента: имя, код (`null` — стереть), восстановление.
 * Портал подставляет хелпер.
 */
export type OnecCatalogItemPatch = Omit<AdminOnecCatalogItemPatchDto, 'portalId'>;

/** Поля формы правки элемента. */
export interface OnecCatalogItemForm {
    name: string;
    code: string;
}

/** Сумма счётчиков отчёта по всем справочникам. */
export interface OnecImportTotals {
    created: number;
    updated: number;
    removed: number;
    restored: number;
    unchanged: number;
    /** Есть что записывать: добавлено, изменено, удалено или вернулось. */
    hasChanges: boolean;
}

/** Какой прогон загрузки идёт сейчас. */
export type OnecImportRun = 'check' | 'apply';

/** Состояние шагов загрузки — для подсказки «что дальше». */
export interface OnecImportStepState {
    hasFile: boolean;
    isChecked: boolean;
    hasChanges: boolean;
    applied: boolean;
}

/** Бейдж итогов отчёта. */
export interface OnecImportBadge {
    key: string;
    label: string;
    tone: Tone;
}

/** Вариант выбора справочника. */
export interface OnecCatalogOption {
    value: string;
    label: string;
}
