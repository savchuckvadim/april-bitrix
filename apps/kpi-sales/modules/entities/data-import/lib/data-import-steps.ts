import type { DataImportStatus } from '../model/types';
import {
    hasWriteStarted,
    isDuplicatesActive,
    isRollbackActive,
    isWriteActive,
    writeStartKind,
} from './data-import-status';

/** Шаги открытой загрузки по порядку (значения — в адресе `?step=`). */
export const DATA_IMPORT_STEPS = ['file', 'duplicates', 'write'] as const;
export type DataImportStep = (typeof DATA_IMPORT_STEPS)[number];

/** Как шаг выглядит на вкладке: готов, идёт, сбой, не сделан, пока закрыт. */
export type DataImportStepState = 'done' | 'running' | 'problem' | 'todo' | 'locked';

export const isDataImportStep = (value: unknown): value is DataImportStep =>
    typeof value === 'string' && (DATA_IMPORT_STEPS as readonly string[]).includes(value);

/** Шаг, на котором открыть загрузку, если в адресе шага нет. */
export const defaultImportStep = (status: DataImportStatus): DataImportStep => {
    if (status === 'uploaded') return 'file';
    // После отката проверка дублей уже есть — дальше снова запись.
    return hasWriteStarted(status) || status === 'rollback_done' ? 'write' : 'duplicates';
};

const duplicatesState = (status: DataImportStatus): DataImportStepState => {
    if (status === 'uploaded') return 'todo';
    if (isDuplicatesActive(status)) return 'running';
    return status === 'duplicates_failed' || status === 'cancelled' ? 'problem' : 'done';
};

const writeState = (status: DataImportStatus): DataImportStepState => {
    if (isWriteActive(status) || isRollbackActive(status)) return 'running';
    if (status === 'write_done') return 'done';
    const kind = writeStartKind(status);
    if (kind === 'resume' || status === 'rollback_failed') return 'problem';
    // Запустить можно (проверка готова или был откат) — иначе ещё рано.
    return kind ? 'todo' : 'locked';
};

/** Состояние вкладки шага по состоянию загрузки. */
export const importStepState = (
    step: DataImportStep,
    status: DataImportStatus,
): DataImportStepState => {
    if (step === 'duplicates') return duplicatesState(status);
    // Файл разобран сразу при загрузке.
    return step === 'write' ? writeState(status) : 'done';
};
