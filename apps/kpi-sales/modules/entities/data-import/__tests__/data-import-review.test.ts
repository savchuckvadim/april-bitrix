import { describe, expect, it } from 'vitest';
import { dataImportErrorText } from '../lib/data-import-error';
import {
    needsWritePreflight,
    uploadForImport,
    writePreflightItems,
} from '../lib/data-import-review';
import { DATA_IMPORT_STATUSES } from '../lib/data-import-status';
import type { DataImportUpload } from '../model/types';

const upload = (importId: string): DataImportUpload => ({
    format: 'csv',
    totals: {
        rows: 1,
        skippedRows: 0,
        companies: 1,
        contacts: 0,
        rowsWithErrors: 0,
        rowsWithWarnings: 0,
    },
    requisites: { organization: 1, ip: 0, withoutAddress: 1, withoutInn: 0 },
    columns: { recognized: [], unrecognized: [], warnings: [] },
    competitors: { recognizedRows: 0, unrecognizedRows: 0, recognized: [], unrecognized: [] },
    issues: [],
    companies: [],
    importId,
    previousUpload: null,
});

describe('предпросмотр открытой загрузки', () => {
    it('разбор этого окна берётся только для своей загрузки', () => {
        const own = upload('imp1');
        expect(uploadForImport('imp1', own)).toBe(own);
        expect(uploadForImport('imp2', own)).toBeNull();
        expect(uploadForImport('imp1', null)).toBeNull();
    });
});

describe('проверка перед записью', () => {
    it('подгружается, только когда запись можно запустить', () => {
        const wanted = DATA_IMPORT_STATUSES.filter(needsWritePreflight).sort();
        expect(wanted).toEqual(
            ['duplicates_done', 'rollback_done', 'write_cancelled', 'write_failed'].sort(),
        );
        expect(needsWritePreflight(null)).toBe(false);
        expect(needsWritePreflight('uploaded')).toBe(false);
        expect(needsWritePreflight('write_running')).toBe(false);
    });

    it('ответ запуска свежее всего; до запуска — проверка; иначе — итог записи', () => {
        const base = { started: [], beforeStart: ['до'], canStart: true, summary: ['итог'] };
        expect(writePreflightItems(base)).toEqual(['до']);
        expect(writePreflightItems({ ...base, started: ['запуск'] })).toEqual(['запуск']);
        expect(writePreflightItems({ ...base, canStart: false })).toEqual(['итог']);
        expect(writePreflightItems({ ...base, canStart: false, summary: undefined })).toEqual([]);
    });

    it('ошибки чтения — запасные тексты по-русски', () => {
        expect(dataImportErrorText(new Error('Network Error'), 'preview')).toBe(
            'Не удалось показать разбор файла — обновите страницу',
        );
        expect(dataImportErrorText(new Error('Network Error'), 'preflight')).toBe(
            'Не удалось проверить поля портала — проверка повторится при записи',
        );
    });
});
