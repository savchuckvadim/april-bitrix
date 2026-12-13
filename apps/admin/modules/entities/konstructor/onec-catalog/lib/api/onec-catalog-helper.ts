import { getAdminKonstructor1c } from '@workspace/nest-admin-api';
import type {
    OnecCatalogItem,
    OnecCatalogItemPatch,
    OnecCatalogListParams,
    OnecCatalogPage,
    OnecCatalogSummary,
    OnecImportReport,
} from '../../model';

/**
 * Единственное место импорта `@workspace/nest-admin-api` в слайсе
 * справочников 1С (`admin/konstructor/onec/catalog*`, доступ SUPER_USER).
 */
export class OnecCatalogHelper {
    private readonly api = getAdminKonstructor1c();

    /** Справочники портала: сколько записей, удалённых, папок. */
    summary(portalId: number): Promise<OnecCatalogSummary[]> {
        return this.api.adminOnecCatalogSummary({ portalId });
    }

    /** Страница элементов: справочник, поиск, удалённые по флагу. */
    list(params: OnecCatalogListParams): Promise<OnecCatalogPage> {
        return this.api.adminOnecCatalogList(params);
    }

    /** Выгрузка бухгалтера (JSON); `dryRun` — только отчёт, без записи. */
    import(portalId: number, file: File, dryRun: boolean): Promise<OnecImportReport> {
        return this.api.adminOnecCatalogImport({ file, portalId, dryRun });
    }

    /** Ручная правка элемента. */
    patch(portalId: number, id: string, patch: OnecCatalogItemPatch): Promise<OnecCatalogItem> {
        return this.api.adminOnecCatalogPatch(id, {
            portalId,
            name: patch.name,
            code: patch.code,
            restore: patch.restore,
        });
    }
}
