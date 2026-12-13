import { describe, expect, it } from 'vitest';
import {
    applyWsEventToList,
    applyWsEventToListItem,
    applyWsEventToState,
} from '../lib/data-import-apply';
import {
    DATA_IMPORT_WS_EVENTS as E,
    dataImportRoom,
    isFinalDataImportWsEvent,
    parseDataImportWsEvent,
    type DataImportWsEvent,
} from '../lib/data-import-ws';
import type {
    DataImportListItem,
    DataImportState,
    DataImportWriteProgress,
} from '../model/types';

const writeProgress = (patch: Partial<DataImportWriteProgress> = {}): DataImportWriteProgress => ({
    phase: 'write',
    percent: 40,
    done: 40,
    total: 100,
    created: 30,
    merged: 5,
    skipped: 3,
    failed: 2,
    requests: 12,
    updatedAt: '2026-12-12T10:00:00.000Z',
    ...patch,
});

const state = (): DataImportState => ({
    session: {
        importId: 'imp-1',
        domain: 'garant.bitrix24.ru',
        createdByUserId: '7',
        fileName: 'база.xlsx',
        fileSize: 1000,
        createdAt: '2026-12-12T09:00:00.000Z',
        totals: { rows: 100, companies: 90, contacts: 120 },
        status: 'duplicates_done',
        updatedAt: '2026-12-12T09:10:00.000Z',
        duplicatesStartedByUserId: '7',
        writeStartedByUserId: null,
        rollbackStartedByUserId: null,
        duplicates: null,
        error: null,
    },
    progress: null,
    duplicates: null,
    write: { progress: null, summary: null, rollback: null },
});

const listItem = (): DataImportListItem => ({
    importId: 'imp-1',
    fileName: 'база.xlsx',
    createdByUserId: '7',
    writeStartedByUserId: '7',
    createdAt: '2026-12-12T09:00:00.000Z',
    updatedAt: '2026-12-12T09:10:00.000Z',
    status: 'write_queued',
    totals: { rows: 100, companies: 90, contacts: 120 },
    percent: null,
    created: 0,
    merged: 0,
    skipped: 0,
    failed: 0,
    error: null,
});

const parse = (event: string, payload: unknown): DataImportWsEvent => {
    const parsed = parseDataImportWsEvent(event, payload);
    if (!parsed) throw new Error('событие не разобрано');
    return parsed;
};

describe('dataImportRoom', () => {
    it('комната портала в нижнем регистре, как у бэка', () => {
        expect(dataImportRoom('Garant.Bitrix24.ru')).toBe('data-import:garant.bitrix24.ru');
    });
});

describe('parseDataImportWsEvent', () => {
    it('ход записи', () => {
        const event = parse(E.WRITE_PROGRESS, {
            importId: 'imp-1',
            domain: 'd',
            status: 'write_running',
            progress: writeProgress(),
        });
        expect(event.kind).toBe('write-progress');
        expect(isFinalDataImportWsEvent(event)).toBe(false);
    });

    it('ход проверки дублей', () => {
        const event = parse(E.DUPLICATES_PROGRESS, {
            importId: 'imp-1',
            status: 'duplicates_running',
            progress: { phase: 'search', percent: 10, done: 5, total: 50, companies: 90, requests: 3, updatedAt: '' },
        });
        expect(event).toMatchObject({ kind: 'duplicates-progress', progress: { percent: 10 } });
    });

    it('остановка записи с итогом и без итога (снята из очереди)', () => {
        expect(
            parse(E.WRITE_CANCELLED, { importId: 'imp-1', status: 'write_cancelled', summary: { created: 1 } }).kind,
        ).toBe('write-finished');
        expect(parse(E.WRITE_CANCELLED, { importId: 'imp-1', status: 'write_cancelled' }).kind).toBe('cancelled');
    });

    it('ошибка: текст сервера или null', () => {
        expect(
            parse(E.WRITE_ERROR, { importId: 'imp-1', status: 'write_failed', message: 'Портал недоступен' }),
        ).toMatchObject({ kind: 'failed', message: 'Портал недоступен' });
        expect(parse(E.ROLLBACK_ERROR, { importId: 'imp-1', status: 'rollback_failed' })).toMatchObject({
            kind: 'failed',
            message: null,
        });
    });

    it('кривые события пропускаются', () => {
        expect(parseDataImportWsEvent(E.WRITE_PROGRESS, null)).toBeNull();
        expect(parseDataImportWsEvent(E.WRITE_PROGRESS, { status: 'write_running' })).toBeNull();
        expect(parseDataImportWsEvent(E.WRITE_PROGRESS, { importId: 'imp-1', status: 'бегу' })).toBeNull();
        expect(
            parseDataImportWsEvent(E.WRITE_PROGRESS, { importId: 'imp-1', status: 'write_running', progress: { percent: 'много' } }),
        ).toBeNull();
        expect(parseDataImportWsEvent('other:event', { importId: 'imp-1', status: 'uploaded' })).toBeNull();
    });
});

describe('applyWsEventToState', () => {
    it('ход записи меняет состояние и прогресс', () => {
        const next = applyWsEventToState(
            state(),
            parse(E.WRITE_PROGRESS, { importId: 'imp-1', status: 'write_running', progress: writeProgress() }),
        );
        expect(next.session.status).toBe('write_running');
        expect(next.write.progress?.created).toBe(30);
    });

    it('итог отката кладётся в write.rollback', () => {
        const next = applyWsEventToState(
            state(),
            parse(E.ROLLBACK_DONE, { importId: 'imp-1', status: 'rollback_done', summary: { companiesDeleted: 3 } }),
        );
        expect(next.session.status).toBe('rollback_done');
        expect(next.write.rollback).toMatchObject({ companiesDeleted: 3 });
    });

    it('ошибка кладёт текст в сессию', () => {
        const next = applyWsEventToState(
            state(),
            parse(E.DUPLICATES_ERROR, { importId: 'imp-1', status: 'duplicates_failed', message: 'Сбой' }),
        );
        expect(next.session).toMatchObject({ status: 'duplicates_failed', error: 'Сбой' });
    });

    it('чужая загрузка не трогает состояние', () => {
        const before = state();
        const next = applyWsEventToState(
            before,
            parse(E.WRITE_DONE, { importId: 'imp-2', status: 'write_done', summary: {} }),
        );
        expect(next).toBe(before);
    });
});

describe('applyWsEventToList', () => {
    it('ход записи обновляет процент и счётчики строки', () => {
        const event = parse(E.WRITE_PROGRESS, { importId: 'imp-1', status: 'write_running', progress: writeProgress() });
        expect(applyWsEventToListItem(listItem(), event)).toMatchObject({
            status: 'write_running',
            percent: 40,
            created: 30,
            merged: 5,
            skipped: 3,
            failed: 2,
        });
    });

    it('ход отката меняет только процент', () => {
        const event = parse(E.ROLLBACK_PROGRESS, {
            importId: 'imp-1',
            status: 'rollback_running',
            progress: writeProgress({ phase: 'rollback', percent: 70, created: 0 }),
        });
        expect(applyWsEventToListItem(listItem(), event)).toMatchObject({ percent: 70, created: 0 });
    });

    it('загрузки нет в списке — null (перечитать список)', () => {
        const event = parse(E.DUPLICATES_CANCELLED, { importId: 'imp-9', status: 'cancelled' });
        expect(applyWsEventToList([listItem()], event)).toBeNull();
    });
});
