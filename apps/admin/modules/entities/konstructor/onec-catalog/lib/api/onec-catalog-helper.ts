// Тег «Admin Konstructor 1C» сгенерирован, но в ручной баррель
// `@workspace/nest-admin-api/src/generated/index.ts` не внесён, поэтому клиент
// берётся прямым путём к сгенерированному файлу. Появится строка в барреле —
// импорт сменится на корневой `@workspace/nest-admin-api`.
import { getAdminKonstructor1c } from '@workspace/nest-admin-api/src/generated/admin-konstructor-1c/admin-konstructor-1c';
import type {
    OnecCatalogItem,
    OnecCatalogItemPatch,
    OnecCatalogListParams,
    OnecCatalogPage,
    OnecCatalogSummary,
    OnecImportReport,
} from '../../model';
import { toCatalogItem } from '../onec-catalog-dto.util';

/**
 * Единственное место импорта `@workspace/nest-admin-api` в слайсе
 * справочников 1С (`admin/konstructor/onec/catalog*`, доступ SUPER_USER).
 * Ответы с элементами приводятся к доменному виду: строковые поля orval
 * описал объектами (см. `model`).
 */
export class OnecCatalogHelper {
    private readonly api = getAdminKonstructor1c();

    /** Справочники портала: сколько записей, удалённых, папок. */
    summary(portalId: number): Promise<OnecCatalogSummary[]> {
        return this.api.adminOnecCatalogSummary({ portalId });
    }

    /** Страница элементов: справочник, поиск, удалённые по флагу. */
    async list(params: OnecCatalogListParams): Promise<OnecCatalogPage> {
        const page = await this.api.adminOnecCatalogList(params);
        return { ...page, items: page.items.map(toCatalogItem) };
    }

    /** Выгрузка бухгалтера (JSON); `dryRun` — только отчёт, без записи. */
    import(portalId: number, file: File, dryRun: boolean): Promise<OnecImportReport> {
        return this.api.adminOnecCatalogImport({ file, portalId, dryRun });
    }

    /**
     * Ручная правка элемента. `code as never` вынужденное: orval развернул
     * nullable-строку тела в `{ [key: string]: unknown } | null`, бэк ждёт
     * строку или `null`. Снимется регенерацией после исправления спеки.
     */
    async patch(
        portalId: number,
        id: string,
        patch: OnecCatalogItemPatch,
    ): Promise<OnecCatalogItem> {
        const item = await this.api.adminOnecCatalogPatch(id, {
            portalId,
            name: patch.name,
            code: patch.code as never,
            restore: patch.restore,
        });
        return toCatalogItem(item);
    }
}
