import { describe, expect, it } from 'vitest';
import {
    dataImportActorBody,
    dataImportDuplicatesBody,
    dataImportStatusParams,
    dataImportWriteBody,
    toOverrides,
    toResponsibleIds,
    validateImportFile,
    validateWriteForm,
} from '../lib/data-import-requests';
import { DATA_IMPORT_TEXT } from '../lib/data-import.texts';
import type { DataImportWriteForm } from '../model/types';

const actor = { domain: 'garant.bitrix24.ru', userId: '15' };

const form = (patch: Partial<DataImportWriteForm> = {}): DataImportWriteForm => ({
    responsibleIds: ['3', '5'],
    newCompanies: 'create',
    matchedCompanies: 'merge',
    overrides: {},
    ...patch,
});

describe('тела запросов', () => {
    it('сотрудник — реальный пользователь, без socketId', () => {
        expect(dataImportActorBody(actor)).toEqual({
            domain: 'garant.bitrix24.ru',
            requesterUserId: '15',
        });
    });

    it('проверка дублей: forceRefresh только при повторе', () => {
        expect(dataImportDuplicatesBody(actor, false)).toEqual(dataImportActorBody(actor));
        expect(dataImportDuplicatesBody(actor, true)).toMatchObject({ forceRefresh: true });
    });

    it('страница совпадений → offset/limit', () => {
        expect(dataImportStatusParams('d', 1, 25)).toEqual({ domain: 'd', offset: 0, limit: 25 });
        expect(dataImportStatusParams('d', 3, 25)).toEqual({ domain: 'd', offset: 50, limit: 25 });
        expect(dataImportStatusParams('d', 0, 25).offset).toBe(0);
    });
});

describe('запись', () => {
    it('ответственные: числа без повторов и мусора, порядок выбора', () => {
        expect(toResponsibleIds(['5', '3', '5', 'x', '0', '-2', '1.5'])).toEqual([5, 3]);
    });

    it('точечные решения уходят все: у компании без цели «по умолчанию» — решение для новых', () => {
        expect(toOverrides({ 'inn:1': 'merge', 'inn:2': 'skip', 'title:ромашка': 'create' })).toEqual([
            { groupKey: 'inn:1', action: 'merge' },
            { groupKey: 'inn:2', action: 'skip' },
            { groupKey: 'title:ромашка', action: 'create' },
        ]);
    });

    it('тело записи с решениями и без пустых overrides', () => {
        expect(dataImportWriteBody(actor, form())).toEqual({
            domain: 'garant.bitrix24.ru',
            requesterUserId: '15',
            responsibleIds: [3, 5],
            actions: { newCompanies: 'create', matchedCompanies: 'merge' },
        });
        const body = dataImportWriteBody(
            actor,
            form({ matchedCompanies: 'skip', overrides: { 'inn:1': 'merge', 'inn:2': 'skip' } }),
        );
        expect(body.actions).toEqual({
            newCompanies: 'create',
            matchedCompanies: 'skip',
            overrides: [
                { groupKey: 'inn:1', action: 'merge' },
                { groupKey: 'inn:2', action: 'skip' },
            ],
        });
    });

    it('без ответственных запись не запускается', () => {
        expect(validateWriteForm(form())).toBeNull();
        expect(validateWriteForm(form({ responsibleIds: [] }))).toBe(
            DATA_IMPORT_TEXT.write.responsiblesRequired,
        );
    });
});

describe('validateImportFile', () => {
    it('принимает xlsx и csv в любом регистре', () => {
        expect(validateImportFile({ name: 'База.XLSX', size: 100 })).toBeNull();
        expect(validateImportFile({ name: 'sdelki.csv', size: 100 })).toBeNull();
    });

    it('отказывает другим типам и файлам больше 10 МБ', () => {
        expect(validateImportFile({ name: 'база.xls', size: 100 })).toBe(DATA_IMPORT_TEXT.upload.badType);
        expect(validateImportFile({ name: 'база.csv', size: 10 * 1024 * 1024 + 1 })).toBe(
            DATA_IMPORT_TEXT.upload.tooBig,
        );
    });
});
