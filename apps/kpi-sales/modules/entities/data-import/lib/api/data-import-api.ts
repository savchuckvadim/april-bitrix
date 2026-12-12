import {
    customAxios,
    getDataImport,
} from '@workspace/nest-kpi-report-sales-api';
import type { DataImportTemplateFormat } from '../data-import.const';
import type { DataImportColumns, DataImportEmployee } from '../../model/review-types';
import type {
    DataImportActor,
    DataImportListItem,
    DataImportSavedPreview,
    DataImportState,
    DataImportUpload,
    DataImportWriteForm,
    DataImportWriteStarted,
} from '../../model/types';
import {
    dataImportActorBody,
    dataImportDuplicatesBody,
    dataImportStatusParams,
    dataImportWriteBody,
} from '../data-import-requests';

/**
 * Ручки загрузки данных (kpi-report-sales, `data-import`) — единственное место
 * импорта generated-клиента раздела. Ключ сессии портала (Bearer) пакет
 * прикладывает сам; сотрудник в телах — реальный пользователь фрейма.
 */
export class DataImportApi {
    private readonly api = getDataImport();

    /**
     * Шаблон: xlsx — generated-функцией; csv — тем же адресом с ?format=csv
     * через customAxios пакета (в generated-клиенте параметра пока нет, а
     * правка пакета пересобирает все фронты).
     */
    downloadTemplate(format: DataImportTemplateFormat = 'xlsx'): Promise<Blob> {
        if (format === 'xlsx') return this.api.dataImportDownloadTemplate();
        return customAxios<Blob>({
            url: '/api/data-import/template',
            method: 'GET',
            params: { format },
            responseType: 'blob',
        });
    }

    preview(actor: DataImportActor, file: File): Promise<DataImportUpload> {
        return this.api.dataImportPreview({
            file,
            domain: actor.domain,
            requesterUserId: actor.userId,
        });
    }

    async list(domain: string): Promise<DataImportListItem[]> {
        return (await this.api.dataImportWriteGetList({ domain })).items;
    }

    status(
        domain: string,
        importId: string,
        page: number,
        pageSize: number,
    ): Promise<DataImportState> {
        return this.api.dataImportSessionGetStatus(
            importId,
            dataImportStatusParams(domain, page, pageSize),
        );
    }

    /** Предпросмотр сохранённой загрузки — как при загрузке файла. */
    savedPreview(domain: string, importId: string): Promise<DataImportSavedPreview> {
        return this.api.dataImportSessionGetPreview(importId, { domain });
    }

    /** Замечания проверки перед записью — без запуска записи. */
    async preflight(domain: string, importId: string): Promise<string[]> {
        return (await this.api.dataImportWriteGetPreflight(importId, { domain })).warnings;
    }

    /**
     * Колонки файла и куда они запишутся. Ручки нет в generated-клиенте —
     * через customAxios пакета (он и разворачивает ответ бэка).
     */
    columns(domain: string, importId: string): Promise<DataImportColumns> {
        return customAxios<DataImportColumns>({
            url: `/api/data-import/${encodeURIComponent(importId)}/columns`,
            method: 'GET',
            params: { domain },
        });
    }

    /** Все активные сотрудники портала — кандидаты в ответственные. */
    async employees(domain: string): Promise<DataImportEmployee[]> {
        const response = await customAxios<{ items: DataImportEmployee[] }>({
            url: '/api/data-import/employees',
            method: 'GET',
            params: { domain },
        });
        return response.items;
    }

    startDuplicates(
        actor: DataImportActor,
        importId: string,
        forceRefresh: boolean,
    ): Promise<DataImportState> {
        return this.api.dataImportSessionStartDuplicates(
            importId,
            dataImportDuplicatesBody(actor, forceRefresh),
        );
    }

    cancel(actor: DataImportActor, importId: string): Promise<DataImportState> {
        return this.api.dataImportSessionCancel(importId, dataImportActorBody(actor));
    }

    startWrite(
        actor: DataImportActor,
        importId: string,
        form: DataImportWriteForm,
    ): Promise<DataImportWriteStarted> {
        return this.api.dataImportWriteStart(importId, dataImportWriteBody(actor, form));
    }

    rollback(actor: DataImportActor, importId: string): Promise<DataImportState> {
        return this.api.dataImportWriteRollback(importId, dataImportActorBody(actor));
    }
}
