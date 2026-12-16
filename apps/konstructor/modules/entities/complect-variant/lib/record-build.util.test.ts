import { describe, expect, it } from 'vitest';
import type { ComplectVariantRecordDto } from '../model/dto';
import { buildOfRecord } from './record-build.util';

const record = (rows: string | null): ComplectVariantRecordDto =>
    ({ id: 1, variantSmartId: 5, rows }) as ComplectVariantRecordDto;

describe('buildOfRecord', () => {
    it('слепок v2 даёт регион и наборы строк', () => {
        const rows = JSON.stringify({
            schemaVersion: 2,
            dealId: 1,
            domain: 'p',
            userId: null,
            serviceSmartId: null,
            regionCode: '77',
            contractCode: null,
            supplyCode: null,
            general: { id: 'general', kind: 'general', rows: [], collapsed: false },
            alternative: [],
            templateId: null,
            savedAt: '2026-12-16',
        });
        const build = buildOfRecord(record(rows));
        expect(build?.regionCode).toBe('77');
        expect(build?.general.rows).toEqual([]);
    });

    it('пустая, битая и легаси-запись — null', () => {
        expect(buildOfRecord(record(null))).toBeNull();
        expect(buildOfRecord(record('{не json'))).toBeNull();
        expect(buildOfRecord(record('{"schemaVersion":1}'))).toBeNull();
    });
});
