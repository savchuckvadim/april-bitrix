import { getAdminKonstructor1c } from '@workspace/nest-admin-api';
import type {
    OnecMappingChange,
    OnecMappingCount,
    OnecMappingEntityType,
    OnecMappingRow,
    OnecPickItem,
} from '../../model';
import { ONEC_PICK_PAGE_SIZE } from '../onec-mapping.consts';

/**
 * Единственное место импорта `@workspace/nest-admin-api` в слайсе
 * соответствий 1С (`admin/konstructor/onec/mappings*` и список элементов
 * справочника для выбора).
 */
export class OnecMappingsHelper {
    private readonly api = getAdminKonstructor1c();

    /** Наши записи типа, текущий выбор и подсказки по каждой ячейке. */
    rows(portalId: number, entityType: OnecMappingEntityType): Promise<OnecMappingRow[]> {
        return this.api.adminOnecCatalogMappings({ portalId, entityType });
    }

    /**
     * Записать правки руками.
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
                itemKey: change.itemKey,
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
            items.push(...result.items);
            pages = result.pages;
            page += 1;
        } while (page <= pages);
        return items;
    }
}
