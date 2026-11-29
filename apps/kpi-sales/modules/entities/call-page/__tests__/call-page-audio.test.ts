import { describe, expect, it } from 'vitest';
import { audioRecordParam, audioRecordQuery, recordAudioSrc } from '../lib/call-page-audio';

const params = (query: string) => new URLSearchParams(query);

describe('call-page-audio — параметр record в маршруте-посреднике', () => {
    it('целое число от 1 пересылается', () => {
        expect(audioRecordParam(params('record=2'))).toBe(2);
        expect(audioRecordParam(params('record=1'))).toBe(1);
        expect(audioRecordParam(params('record=12'))).toBe(12);
    });

    it('другие параметры рядом не мешают', () => {
        expect(audioRecordParam(params('x=1&record=3&y=2'))).toBe(3);
    });

    it('нет параметра — не пересылаем: звук как раньше', () => {
        expect(audioRecordParam(params(''))).toBeNull();
        expect(audioRecordParam(params('other=2'))).toBeNull();
    });

    it('0, минус, «abc», «1.5», пустое, степень и пробелы — не пересылаем', () => {
        for (const bad of ['0', '-1', 'abc', '1.5', '', '1e2', '+2', ' 2', '2 ', '0x10']) {
            expect(audioRecordParam(params(`record=${encodeURIComponent(bad)}`))).toBeNull();
        }
    });

    it('два параметра record — не пересылаем', () => {
        expect(audioRecordParam(params('record=2&record=3'))).toBeNull();
        expect(audioRecordParam(params('record=2&record=2'))).toBeNull();
    });

    it('слишком длинное число — не номер записи', () => {
        expect(audioRecordParam(params('record=1234567890123'))).toBeNull();
    });

    it('хвост адреса бэкенда: номер или пусто', () => {
        expect(audioRecordQuery(2)).toBe('?record=2');
        expect(audioRecordQuery(null)).toBe('');
    });
});

describe('call-page-audio — адрес звука записи', () => {
    it('номер записи — параметром адреса прокси', () => {
        expect(recordAudioSrc('/api/call/abc/audio', 2)).toBe('/api/call/abc/audio?record=2');
    });

    it('в адресе уже есть параметры — добавляем через &', () => {
        expect(recordAudioSrc('/api/call/abc/audio?x=1', 3)).toBe(
            '/api/call/abc/audio?x=1&record=3',
        );
    });
});
