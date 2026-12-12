import { getDataImport } from '@workspace/nest-kpi-report-sales-api';
import type {
    DataImportActor,
    DataImportListItem,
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

    downloadTemplate(): Promise<Blob> {
        return this.api.dataImportDownloadTemplate();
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
