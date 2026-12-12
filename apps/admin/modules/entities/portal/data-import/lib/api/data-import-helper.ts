import { getAdminDataImport } from '@workspace/nest-admin-api';
import type {
    DataImportFieldRow,
    DataImportFieldsResponse,
    DataImportInstallRequest,
    DataImportInstallResponse,
    DataImportMappingRequest,
} from '../../model';

/**
 * Единственное место импорта `@workspace/nest-admin-api` для полей
 * «Загрузки данных» (admin/data-import/fields).
 */
export class DataImportHelper {
    private api: ReturnType<typeof getAdminDataImport>;

    constructor() {
        this.api = getAdminDataImport();
    }

    /** refresh — модель портала мимо кэшей сервера (кнопка «Обновить»). */
    async list(
        domain: string,
        refresh = false,
    ): Promise<DataImportFieldsResponse> {
        return this.api.dataImportFieldsAdminList(
            refresh ? { domain, refresh } : { domain },
        );
    }

    async saveMapping(
        request: DataImportMappingRequest,
    ): Promise<DataImportFieldRow> {
        return this.api.dataImportFieldsAdminSaveMapping(request);
    }

    async install(
        request: DataImportInstallRequest,
    ): Promise<DataImportInstallResponse> {
        return this.api.dataImportFieldsAdminInstall(request);
    }
}
