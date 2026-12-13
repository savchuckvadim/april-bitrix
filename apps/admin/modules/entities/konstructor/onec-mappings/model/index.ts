/**
 * Соответствия «наш код ↔ элемент справочника 1С»
 * (`admin/konstructor/onec/mappings*`). Доменные имена поверх
 * сгенерированных DTO `@workspace/nest-admin-api`.
 */
import type {
    AdminOnecCatalogItemDto,
    AdminOnecCountDto,
    AdminOnecMappingCellDto,
    AdminOnecMappingCellDtoSource,
    AdminOnecMappingChangeDto,
    AdminOnecMappingRowDto,
    OnecItemRefDto,
} from '@workspace/nest-admin-api';
import { AdminOnecCatalogMappingsEntityType } from '@workspace/nest-admin-api';

/** Что сопоставляем: комплект, поставка, инфоблок, поставщик, менеджер, вид договора. */
export type OnecMappingEntityType = AdminOnecCatalogMappingsEntityType;
/** Значения типа сущности (рантайм-константа). */
export const ONEC_MAPPING_ENTITY = AdminOnecCatalogMappingsEntityType;

/** Откуда соответствие: подсказка автоподбора или выбор человека. */
export type OnecMappingSource = NonNullable<AdminOnecMappingCellDtoSource>;

/** Ответ «сколько записано / заполнено». */
export type OnecMappingCount = AdminOnecCountDto;

/** Сырые формы ответа сгенерированного клиента. */
export type OnecItemRefRaw = OnecItemRefDto;
export type OnecMappingRowRaw = AdminOnecMappingRowDto;
export type OnecCatalogItemRaw = AdminOnecCatalogItemDto;

/*
 * Поля, тип которых в сгенерированном клиенте потерян: orval развернул
 * `nullable` без `type` в `{ [key: string]: unknown } | null`. По бэку
 * (`back/apps/admin/src/konstructor/onec/dto/admin-onec-catalog.dto.ts`,
 * `OnecItemRefDto`) это строки. После исправления спеки и регенерации
 * переопределения сводятся к алиасам.
 */

/** Ссылка на элемент справочника 1С. */
export interface OnecItemRef extends Omit<OnecItemRefDto, 'guid' | 'code'> {
    guid: string | null;
    code: string | null;
}

/** Элемент для выбора в ячейке: папку выбрать нельзя. */
export interface OnecPickItem extends OnecItemRef {
    isFolder: boolean;
}

/** Ячейка: справочник, текущий выбор, источник и подсказка. */
export interface OnecMappingCell
    extends Omit<AdminOnecMappingCellDto, 'current' | 'source' | 'suggestion'> {
    current: OnecItemRef | null;
    source: OnecMappingSource | null;
    suggestion: OnecItemRef | null;
}

/** Наша запись и её ячейки по справочникам 1С. */
export interface OnecMappingRow extends Omit<AdminOnecMappingRowDto, 'hint' | 'cells'> {
    hint: string | null;
    cells: OnecMappingCell[];
}

/** Одна правка соответствия; `itemKey: null` — снять. */
export interface OnecMappingChange extends Omit<AdminOnecMappingChangeDto, 'itemKey'> {
    itemKey: string | null;
}

export * from './onec-mapping-view';
