import { describe, expect, it } from 'vitest';
import {
    dataImportActions,
    dataImportManageAccess,
    dataImportUploadAccess,
} from '../lib/data-import-access';
import { DATA_IMPORT_TEXT } from '../lib/data-import.texts';
import type { DataImportViewer } from '../model/types';

const viewer = (patch: Partial<DataImportViewer> = {}): DataImportViewer => ({
    userId: '7',
    isSuperUser: false,
    isViewAs: false,
    ...patch,
});

describe('dataImportManageAccess', () => {
    it('автор загрузки управляет своей', () => {
        expect(dataImportManageAccess('7', viewer())).toEqual({ allowed: true, reason: null });
    });

    it('чужую — нельзя, с понятной причиной', () => {
        expect(dataImportManageAccess('8', viewer())).toEqual({
            allowed: false,
            reason: DATA_IMPORT_TEXT.notOwner,
        });
    });

    it('суперпользователь управляет любой', () => {
        expect(dataImportManageAccess('8', viewer({ isSuperUser: true })).allowed).toBe(true);
    });

    it('в «Смотреть как…» нельзя никому, даже автору и суперпользователю', () => {
        const access = dataImportManageAccess('7', viewer({ isViewAs: true, isSuperUser: true }));
        expect(access).toEqual({ allowed: false, reason: DATA_IMPORT_TEXT.viewAs });
    });

    it('загрузка файла закрыта только в «Смотреть как…»', () => {
        expect(dataImportUploadAccess(viewer()).allowed).toBe(true);
        expect(dataImportUploadAccess(viewer({ isViewAs: true })).reason).toBe(DATA_IMPORT_TEXT.viewAs);
    });
});

describe('dataImportActions', () => {
    const allowed = { allowed: true, reason: null };

    it('без прав — ни одной кнопки', () => {
        const actions = dataImportActions('write_cancelled', {
            allowed: false,
            reason: DATA_IMPORT_TEXT.notOwner,
        });
        expect(Object.values(actions).every(value => value === false)).toBe(true);
    });

    it('остановленная запись: продолжить и откатить', () => {
        expect(dataImportActions('write_cancelled', allowed)).toEqual({
            startDuplicates: false,
            restartDuplicates: false,
            startWrite: true,
            resumeWrite: true,
            cancel: false,
            rollback: true,
        });
    });

    it('идёт запись: только остановить', () => {
        const actions = dataImportActions('write_running', allowed);
        expect(actions.cancel).toBe(true);
        expect(actions.rollback).toBe(false);
        expect(actions.startWrite).toBe(false);
    });

    it('дубли проверены: запись и повторная проверка', () => {
        const actions = dataImportActions('duplicates_done', allowed);
        expect(actions.startWrite).toBe(true);
        expect(actions.resumeWrite).toBe(false);
        expect(actions.restartDuplicates).toBe(true);
    });
});
