import { describe, expect, it } from 'vitest';
import {
    canCancelDataImport,
    canRestartDuplicates,
    canRollbackDataImport,
    canStartDuplicates,
    DATA_IMPORT_STATUSES,
    dataImportStatusView,
    hasWriteStarted,
    isDataImportBusy,
    isDataImportStatus,
    writeStartKind,
} from '../lib/data-import-status';

describe('dataImportStatusView', () => {
    it('у каждого состояния русская подпись без кодов', () => {
        expect(DATA_IMPORT_STATUSES).toHaveLength(15);
        for (const status of DATA_IMPORT_STATUSES) {
            const { label } = dataImportStatusView(status);
            expect(label).toMatch(/[а-яё]/i);
            expect(label).not.toMatch(/[a-z_]/i);
        }
    });

    it('называет состояния по-человечески', () => {
        expect(dataImportStatusView('write_running')).toEqual({ label: 'Идёт запись', tone: 'info' });
        expect(dataImportStatusView('write_done').label).toBe('Записано');
        expect(dataImportStatusView('rollback_done').label).toBe('Откачено');
        expect(dataImportStatusView('cancelled').label).toBe('Проверка дублей остановлена');
    });

    it('незнакомое значение — нейтральная подпись, не код', () => {
        expect(dataImportStatusView('something_new')).toEqual({
            label: 'Состояние неизвестно',
            tone: 'muted',
        });
    });
});

describe('isDataImportStatus', () => {
    it('узнаёт только известные состояния', () => {
        expect(isDataImportStatus('duplicates_done')).toBe(true);
        expect(isDataImportStatus('done')).toBe(false);
        expect(isDataImportStatus(5)).toBe(false);
    });
});

describe('переходы', () => {
    it('проверка дублей: впервые, после сбоя, остановки и отката', () => {
        expect(canStartDuplicates('uploaded')).toBe(true);
        expect(canStartDuplicates('duplicates_failed')).toBe(true);
        expect(canStartDuplicates('cancelled')).toBe(true);
        expect(canStartDuplicates('rollback_done')).toBe(true);
        expect(canStartDuplicates('duplicates_done')).toBe(false);
        expect(canStartDuplicates('write_done')).toBe(false);
    });

    it('проверить заново — только готовую проверку до записи', () => {
        expect(canRestartDuplicates('duplicates_done')).toBe(true);
        expect(canRestartDuplicates('write_cancelled')).toBe(false);
        expect(hasWriteStarted('write_cancelled')).toBe(true);
        expect(hasWriteStarted('rollback_done')).toBe(false);
    });

    it('запуск записи: первый, продолжение, заново после отката', () => {
        expect(writeStartKind('duplicates_done')).toBe('start');
        expect(writeStartKind('write_failed')).toBe('resume');
        expect(writeStartKind('write_cancelled')).toBe('resume');
        expect(writeStartKind('rollback_done')).toBe('again');
        expect(writeStartKind('write_done')).toBeNull();
        expect(writeStartKind('uploaded')).toBeNull();
    });

    it('остановить — проверку и запись, откат — нет', () => {
        expect(canCancelDataImport('duplicates_running')).toBe(true);
        expect(canCancelDataImport('write_queued')).toBe(true);
        expect(canCancelDataImport('rollback_running')).toBe(false);
        expect(isDataImportBusy('rollback_running')).toBe(true);
        expect(isDataImportBusy('write_done')).toBe(false);
    });

    it('откатить — после записи, не во время неё', () => {
        expect(canRollbackDataImport('write_done')).toBe(true);
        expect(canRollbackDataImport('write_failed')).toBe(true);
        expect(canRollbackDataImport('rollback_failed')).toBe(true);
        expect(canRollbackDataImport('write_running')).toBe(false);
        expect(canRollbackDataImport('duplicates_done')).toBe(false);
    });
});
