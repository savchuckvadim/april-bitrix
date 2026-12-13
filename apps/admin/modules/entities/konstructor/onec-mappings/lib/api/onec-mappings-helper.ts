// Тег «Admin Konstructor 1C» сгенерирован, но в ручной баррель
// `@workspace/nest-admin-api/src/generated/index.ts` не внесён, поэтому клиент
// берётся прямым путём к сгенерированному файлу. Появится строка в барреле —
// импорт сменится на корневой `@workspace/nest-admin-api`.
import { getAdminKonstructor1c } from '@workspace/nest-admin-api/src/generated/admin-konstructor-1c/admin-konstructor-1c';
import type {
    OnecMappingChange,
    OnecMappingCount,
    OnecMappingEntityType,
    OnecMappingRow,
    OnecPickItem,
} from '../../model';
import { ONEC_PICK_PAGE_SIZE } from '../onec-mapping.consts';
import { toMappingRow, toPickItem } from '../onec-mapping-dto.util';

/**
 * Единственное место импорта `@workspace/nest-admin-api` в слайсе
 * соответствий 1С (`admin/konstructor/onec/mappings*` и список элементов
 * справочника для выбора). Ответы приводятся к доменному виду: строковые
 * поля orval описал объектами (см. `model`).
 */
export class OnecMappingsHelper {
    private readonly api = getAdminKonstructor1c();

    /** Наши записи типа, текущий выбор и подсказки по каждой ячейке. */
    async rows(portalId: number, entityType: OnecMappingEntityType): Promise<OnecMappingRow[]> {
        const rows = await this.api.adminOnecCatalogMappings({ portalId, entityType });
        return rows.map(toMappingRow);
    }

    /**
     * Записать правки руками. `itemKey as never` вынужденное: orval
     * развернул nullable-строку в `{ [key: string]: unknown } | null`, бэк
     * ждёт строку или `null`. Снимется регенерацией после исправления спеки.
     */
    write(
        portalId: number,
        entityType: OnecMappingEntityType,
        changes: readonly OnecMappingChange[],
    ): Promise<OnecMappingCount> {
        return this.api.adminOnecCatalogWriteMappings({
            portalId,
            entityType,
            changes: changes.map(change => ({
                entityCode: change.entityCode,
                catalog: change.catalog,
                itemKey: change.itemKey as never,
            })),
        });
    }

    /** Заполнить пустые ячейки подсказками; выбранное руками бэк не трогает. */
    autoFill(portalId: number, entityType: OnecMappingEntityType): Promise<OnecMappingCount> {
        return this.api.adminOnecCatalogAutoFill({ portalId, entityType });
    }

    /** Все живые элементы справочника: страницами по максимуму ручки, пока не кончатся. */
    async catalogItems(portalId: number, catalog: string): Promise<OnecPickItem[]> {
        const items: OnecPickItem[] = [];
        let page = 1;
        let pages = 1;
        do {
            const result = await this.api.adminOnecCatalogList({
                portalId,
                catalog,
                page,
                pageSize: ONEC_PICK_PAGE_SIZE,
            });
            items.push(...result.items.map(toPickItem));
            pages = result.pages;
            page += 1;
        } while (page <= pages);
        return items;
    }
}
