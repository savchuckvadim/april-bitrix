import type {
    DataImportActor,
    DataImportApi,
    DataImportErrorAction,
    DataImportState,
} from '@/modules/entities/data-import';

/** Команды над загрузкой без формы: остановить, откатить, проверить дубли. */
export type DataImportCommand = 'duplicates' | 'duplicates-again' | 'cancel' | 'rollback';

/** Под каким действием показывать ошибку команды. */
export const DATA_IMPORT_COMMAND_ERROR: Readonly<Record<DataImportCommand, DataImportErrorAction>> = {
    duplicates: 'duplicates',
    'duplicates-again': 'duplicates',
    cancel: 'cancel',
    rollback: 'rollback',
};

/** Выполнить команду: ответ — свежее состояние загрузки. */
export const runDataImportCommand = (
    api: DataImportApi,
    actor: DataImportActor,
    command: DataImportCommand,
    importId: string,
): Promise<DataImportState> => {
    switch (command) {
        case 'duplicates':
            return api.startDuplicates(actor, importId, false);
        case 'duplicates-again':
            return api.startDuplicates(actor, importId, true);
        case 'cancel':
            return api.cancel(actor, importId);
        case 'rollback':
            return api.rollback(actor, importId);
    }
};
