import type { DataImportStatus, DataImportViewer } from '../model/types';
import {
    canCancelDataImport,
    canRestartDuplicates,
    canRollbackDataImport,
    canStartDuplicates,
    writeStartKind,
} from './data-import-status';
import { DATA_IMPORT_TEXT } from './data-import.texts';

/**
 * Можно ли управлять загрузкой (запускать проверку и запись, останавливать,
 * откатывать): автор загрузки или суперпользователь April — как на бэке
 * (решение владельца 12.12.2026). В «Смотреть как…» — никому: бэк закрывает
 * пишущие ручки в этом режиме.
 */
export interface DataImportManageAccess {
    allowed: boolean;
    /** Почему нельзя — текстом для подсказки; можно — null. */
    reason: string | null;
}

export const dataImportManageAccess = (
    createdByUserId: string,
    viewer: DataImportViewer,
): DataImportManageAccess => {
    if (viewer.isViewAs) return { allowed: false, reason: DATA_IMPORT_TEXT.viewAs };
    if (viewer.isSuperUser || createdByUserId === viewer.userId) {
        return { allowed: true, reason: null };
    }
    return { allowed: false, reason: DATA_IMPORT_TEXT.notOwner };
};

/** Загружать новый файл может любой сотрудник, кроме режима «Смотреть как…». */
export const dataImportUploadAccess = (viewer: DataImportViewer): DataImportManageAccess =>
    viewer.isViewAs
        ? { allowed: false, reason: DATA_IMPORT_TEXT.viewAs }
        : { allowed: true, reason: null };

/** Какие действия показать у загрузки (в списке и на открытой загрузке). */
export interface DataImportActions {
    startDuplicates: boolean;
    restartDuplicates: boolean;
    startWrite: boolean;
    /** Продолжить остановленную или прерванную запись. */
    resumeWrite: boolean;
    cancel: boolean;
    rollback: boolean;
}

const NO_ACTIONS: DataImportActions = {
    startDuplicates: false,
    restartDuplicates: false,
    startWrite: false,
    resumeWrite: false,
    cancel: false,
    rollback: false,
};

/**
 * Действия по состоянию и правам. Чужому сотруднику кнопки не показываются
 * вовсе; в «Смотреть как…» тоже — вместо них подсказка (reason доступа).
 */
export const dataImportActions = (
    status: DataImportStatus,
    access: DataImportManageAccess,
): DataImportActions => {
    if (!access.allowed) return NO_ACTIONS;
    const kind = writeStartKind(status);
    return {
        startDuplicates: canStartDuplicates(status),
        restartDuplicates: canRestartDuplicates(status),
        startWrite: kind !== null,
        resumeWrite: kind === 'resume',
        cancel: canCancelDataImport(status),
        rollback: canRollbackDataImport(status),
    };
};
