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

/** Ссылка на элемент справочника 1С. */
export type OnecItemRef = OnecItemRefDto;

/**
 * Элемент справочника для выбора в ячейке: ссылка и признак папки (папку
 * выбрать нельзя). Элемент списка справочника подходит под него как есть.
 */
export type OnecPickItem = OnecItemRef & Pick<AdminOnecCatalogItemDto, 'isFolder'>;

/** Ячейка: справочник, текущий выбор, источник и подсказка. */
export type OnecMappingCell = AdminOnecMappingCellDto;

/** Наша запись и её ячейки по справочникам 1С. */
export type OnecMappingRow = AdminOnecMappingRowDto;

/** Одна правка соответствия; `itemKey: null` — снять. */
export type OnecMappingChange = AdminOnecMappingChangeDto;

export * from './onec-mapping-view';
